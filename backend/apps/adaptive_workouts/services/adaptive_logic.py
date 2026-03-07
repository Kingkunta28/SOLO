from __future__ import annotations

from collections import defaultdict
from datetime import timedelta
from typing import Any

from django.db import transaction
from django.utils import timezone

from apps.adaptive_workouts.models import PerformanceLog, WorkoutPlan, WorkoutProfile, WorkoutSession
from apps.adaptive_workouts.services.ai_engine import generate_adaptive_plan, generate_initial_plan
from apps.game.models import Profile as GameProfile
from apps.game.models import XPHistory
from apps.game.services.badge_service import check_workout_badges
from apps.game.services.progression import add_xp


def classify_adaptive_status(avg_difficulty: float, fatigue_score: float) -> str:
    if fatigue_score >= 7 or avg_difficulty > 8:
        return "Deloading"
    if avg_difficulty < 6:
        return "Progressing"
    return "Maintaining"


def _parse_rep_target(rep_target: str) -> int:
    digits = []
    current = ""
    for char in rep_target:
        if char.isdigit():
            current += char
        elif current:
            digits.append(int(current))
            current = ""
    if current:
        digits.append(int(current))
    if not digits:
        return 10
    return max(digits)


def _planned_totals_from_exercises(exercises: list[dict[str, Any]]) -> tuple[int, int]:
    total_sets = 0
    total_reps = 0
    for exercise in exercises:
        sets = int(exercise.get("sets", 0))
        reps = _parse_rep_target(str(exercise.get("reps", "10")))
        total_sets += max(0, sets)
        total_reps += max(0, sets * reps)
    return total_sets, total_reps


def _totals_from_performance_log(exercises: list[dict[str, Any]]) -> tuple[int, int]:
    sets = 0
    reps = 0
    for exercise in exercises:
        completed_sets = exercise.get("completed_sets", [])
        for value in completed_sets:
            try:
                reps_done = int(value)
            except (TypeError, ValueError):
                reps_done = 0
            if reps_done > 0:
                sets += 1
                reps += reps_done
    return sets, reps


@transaction.atomic
def create_workout_plan_for_profile(profile: WorkoutProfile, week_number: int | None = None) -> WorkoutPlan:
    target_week = week_number or (profile.workout_plans.first().week_number + 1 if profile.workout_plans.exists() else 1)
    if target_week == 1:
        plan_payload = generate_initial_plan(profile)
    else:
        previous_plan = profile.workout_plans.filter(week_number=target_week - 1).first()
        recent_logs = list(
            PerformanceLog.objects.filter(user=profile.user)
            .order_by("-date", "-created_at")
            .values("date", "total_sets", "total_reps", "perceived_difficulty")[:14]
        )
        avg_difficulty = (
            sum(item["perceived_difficulty"] for item in recent_logs) / len(recent_logs)
            if recent_logs
            else 7
        )
        plan_payload = generate_adaptive_plan(
            profile=profile,
            previous_plan=previous_plan.generated_plan if previous_plan else {},
            performance_logs=recent_logs,
            avg_difficulty=avg_difficulty,
        )

    plan = WorkoutPlan.objects.create(
        workout_profile=profile,
        week_number=target_week,
        generated_plan=plan_payload,
    )
    for session in plan_payload.get("sessions", []):
        WorkoutSession.objects.create(
            workout_plan=plan,
            day_number=int(session["day"]),
            exercises=session["exercises"],
        )
    return plan


def _game_profile_for_user(user) -> GameProfile:
    profile, _ = GameProfile.objects.get_or_create(user=user)
    return profile


def _award_session_rewards(workout_profile: WorkoutProfile) -> None:
    profile = _game_profile_for_user(workout_profile.user)
    add_xp(profile, 50, XPHistory.SOURCE_MANUAL)
    profile.strength += 2
    profile.energy += 1
    profile.save(update_fields=["strength", "energy"])


def _award_week_completion_rewards(workout_profile: WorkoutProfile) -> None:
    profile = _game_profile_for_user(workout_profile.user)
    add_xp(profile, 200, XPHistory.SOURCE_MANUAL)


@transaction.atomic
def complete_workout_session(
    session: WorkoutSession,
    perceived_difficulty: int,
    notes: str = "",
    performed_exercises: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    profile = session.workout_plan.workout_profile
    if session.completed:
        return {
            "session": session,
            "already_completed": True,
            "week_completed_now": False,
            "next_plan_created": False,
            "adaptive_status": "Maintaining",
            "xp_gained": 0,
        }

    performed = performed_exercises or []
    total_sets, total_reps = _totals_from_performance_log(performed)
    if total_sets == 0:
        total_sets, total_reps = _planned_totals_from_exercises(session.exercises)

    difficulty = max(1, min(10, int(perceived_difficulty)))
    fatigue_increment = difficulty / 10
    profile.fatigue_score = min(10, profile.fatigue_score + fatigue_increment)
    profile.save(update_fields=["fatigue_score"])

    session.performance_log = {
        "performed_exercises": performed,
        "difficulty": difficulty,
        "total_sets": total_sets,
        "total_reps": total_reps,
        "notes": notes.strip(),
        "completed_at": timezone.now().isoformat(),
    }
    session.completed = True
    session.save(update_fields=["performance_log", "completed"])

    PerformanceLog.objects.create(
        user=profile.user,
        date=timezone.now().date(),
        total_sets=total_sets,
        total_reps=total_reps,
        perceived_difficulty=difficulty,
        notes=notes.strip(),
    )
    check_workout_badges(profile.user)

    _award_session_rewards(profile)

    all_completed = not session.workout_plan.sessions.filter(completed=False).exists()
    next_plan_created = False
    if all_completed:
        _award_week_completion_rewards(profile)
        difficulty_logs = list(
            PerformanceLog.objects.filter(user=profile.user).order_by("-date", "-created_at").values_list("perceived_difficulty", flat=True)[:14]
        )
        avg_difficulty = (sum(difficulty_logs) / len(difficulty_logs)) if difficulty_logs else difficulty
        profile.fatigue_score = max(0, round(profile.fatigue_score * 0.45, 2))
        profile.current_phase += 1
        profile.save(update_fields=["fatigue_score", "current_phase"])
        next_week = session.workout_plan.week_number + 1
        if not profile.workout_plans.filter(week_number=next_week).exists():
            create_workout_plan_for_profile(profile, week_number=next_week)
            next_plan_created = True
        adaptive_status = classify_adaptive_status(avg_difficulty, profile.fatigue_score)
    else:
        adaptive_status = classify_adaptive_status(difficulty, profile.fatigue_score)

    return {
        "session": session,
        "already_completed": False,
        "week_completed_now": all_completed,
        "next_plan_created": next_plan_created,
        "adaptive_status": adaptive_status,
        "xp_gained": 50,
    }


def dashboard_metrics(profile: WorkoutProfile) -> dict[str, Any]:
    current_plan = profile.workout_plans.first()
    if not current_plan:
        return {
            "has_active_plan": False,
            "current_week": 0,
            "phase": profile.current_phase,
            "weekly_progress_percent": 0,
            "adaptive_status": "Maintaining",
            "sessions": [],
            "charts": {
                "volume_over_time": [],
                "fatigue_trend": [],
                "muscle_emphasis": {"push": 0, "pull": 0, "legs": 0, "core": 0},
            },
        }

    sessions = list(current_plan.sessions.all())
    completed_count = sum(1 for item in sessions if item.completed)
    progress = round((completed_count / len(sessions)) * 100, 2) if sessions else 0

    recent_logs = list(PerformanceLog.objects.filter(user=profile.user).order_by("-date", "-created_at")[:30])
    avg_difficulty = (
        sum(item.perceived_difficulty for item in recent_logs[:7]) / len(recent_logs[:7])
        if recent_logs[:7]
        else 7
    )

    by_week: dict[tuple[int, int], int] = defaultdict(int)
    for log in recent_logs:
        iso = log.date.isocalendar()
        by_week[(iso.year, iso.week)] += log.total_sets
    volume_over_time = [
        {"label": f"{year}-W{week}", "total_sets": total}
        for (year, week), total in sorted(by_week.items())[-8:]
    ]

    fatigue_trend = []
    running_fatigue = 0.0
    for i in range(13, -1, -1):
        day = timezone.now().date() - timedelta(days=i)
        day_logs = [item for item in recent_logs if item.date == day]
        if day_logs:
            running_fatigue = max(0, min(10, running_fatigue + (sum(x.perceived_difficulty for x in day_logs) / (10 * len(day_logs))) - 0.2))
        else:
            running_fatigue = max(0, running_fatigue - 0.15)
        fatigue_trend.append({"date": day.isoformat(), "fatigue": round(running_fatigue, 2)})

    keywords = {
        "push": ("push", "press", "dip", "pike"),
        "pull": ("row", "pull", "chin"),
        "legs": ("squat", "lunge", "hinge", "calf", "jump"),
        "core": ("plank", "core", "crunch", "dead bug", "hollow"),
    }
    muscle_emphasis = {"push": 0, "pull": 0, "legs": 0, "core": 0}
    for session in sessions:
        for exercise in session.exercises:
            name = str(exercise.get("name", "")).lower()
            for group, terms in keywords.items():
                if any(term in name for term in terms):
                    muscle_emphasis[group] += int(exercise.get("sets", 1))
                    break

    return {
        "has_active_plan": True,
        "current_week": current_plan.week_number,
        "phase": profile.current_phase,
        "weekly_progress_percent": progress,
        "adaptive_status": classify_adaptive_status(avg_difficulty, profile.fatigue_score),
        "sessions": sessions,
        "charts": {
            "volume_over_time": volume_over_time,
            "fatigue_trend": fatigue_trend,
            "muscle_emphasis": muscle_emphasis,
        },
    }


def get_daily_session(profile: WorkoutProfile) -> WorkoutSession | None:
    current_plan = profile.workout_plans.first()
    if not current_plan:
        return None
    sessions = list(current_plan.sessions.all())
    if not sessions:
        return None

    sessions.sort(key=lambda item: item.day_number)
    # Lock a single daily session for the full local day; switch only after 00:00.
    mapped_day = ((timezone.localtime().isoweekday() - 1) % len(sessions)) + 1
    for session in sessions:
        if session.day_number == mapped_day:
            return session
    return sessions[0]
