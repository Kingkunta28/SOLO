import json
import os
from copy import deepcopy
from typing import Any

from apps.adaptive_workouts.models import WorkoutProfile

INITIAL_SYSTEM_PROMPT = """
You are an elite calisthenics and home training coach. Design a weekly home workout program based on:
Goal
Experience level
Available days
Equipment available
Rules:
Only home exercises
Include progression strategy
Balance push, pull, legs, core
Include tempo or intensity methods if advanced
Avoid unsafe movements
Return ONLY structured JSON:
{ "weekly_focus": "", "sessions": [ { "day": 1, "focus": "", "estimated_duration_minutes": 45, "exercises": [ { "name": "", "sets": 4, "reps": "8-12", "rest_seconds": 60, "progression_note": "" } ] } ] }
No explanation. JSON only.
""".strip()

ADAPTIVE_UPDATE_SYSTEM_PROMPT = """
You are an adaptive performance AI coach. Adjust the next week’s home workout plan based on:
If difficulty < 6: Increase volume or reps.
If difficulty 7-8: Maintain with small progression.
If difficulty > 8: Reduce volume and increase recovery.
If fatigue_score high: Insert deload session.
Return ONLY updated JSON plan. Keep home workout restriction.
""".strip()


class AIGenerationError(Exception):
    pass


def _openai_client():
    try:
        from openai import OpenAI
    except ModuleNotFoundError as exc:
        raise AIGenerationError("openai package is not installed in the active Python environment.") from exc

    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise AIGenerationError("OPENAI_API_KEY is not configured.")
    return OpenAI(api_key=api_key)


def _strip_code_fence(raw: str) -> str:
    content = raw.strip()
    if content.startswith("```"):
        content = content.strip("`")
        if content.lower().startswith("json"):
            content = content[4:]
    return content.strip()


def _validate_exercise(exercise: dict[str, Any]) -> dict[str, Any]:
    required = ("name", "sets", "reps", "rest_seconds", "progression_note")
    for key in required:
        if key not in exercise:
            raise AIGenerationError(f"Missing exercise field: {key}")
    name = str(exercise["name"]).strip()
    reps = str(exercise["reps"]).strip()
    progression_note = str(exercise["progression_note"]).strip()
    sets = int(exercise["sets"])
    rest_seconds = int(exercise["rest_seconds"])
    if not name or sets <= 0 or not reps or rest_seconds < 0:
        raise AIGenerationError("Exercise payload is invalid.")
    return {
        "name": name,
        "sets": sets,
        "reps": reps,
        "rest_seconds": rest_seconds,
        "progression_note": progression_note,
    }


def validate_plan_payload(payload: dict[str, Any], expected_days: int) -> dict[str, Any]:
    if not isinstance(payload, dict):
        raise AIGenerationError("Plan must be a JSON object.")
    if "weekly_focus" not in payload or "sessions" not in payload:
        raise AIGenerationError("Plan missing required keys.")
    sessions = payload["sessions"]
    if not isinstance(sessions, list) or not sessions:
        raise AIGenerationError("Plan must include at least one session.")

    validated_sessions = []
    used_days = set()
    for session in sessions:
        for key in ("day", "focus", "estimated_duration_minutes", "exercises"):
            if key not in session:
                raise AIGenerationError(f"Missing session field: {key}")
        day = int(session["day"])
        if day <= 0 or day in used_days:
            raise AIGenerationError("Session day values must be unique positive integers.")
        used_days.add(day)
        exercises = session["exercises"]
        if not isinstance(exercises, list) or not exercises:
            raise AIGenerationError("Session must include exercises.")
        validated_sessions.append(
            {
                "day": day,
                "focus": str(session["focus"]).strip() or "General",
                "estimated_duration_minutes": int(session["estimated_duration_minutes"]),
                "exercises": [_validate_exercise(exercise) for exercise in exercises],
            }
        )
    if len(validated_sessions) > expected_days:
        raise AIGenerationError("AI returned more sessions than available training days.")
    validated_sessions.sort(key=lambda item: item["day"])
    return {
        "weekly_focus": str(payload["weekly_focus"]).strip() or "Adaptive Home Progression",
        "sessions": validated_sessions,
    }


def _safe_parse_json(raw_content: str) -> dict[str, Any]:
    try:
        return json.loads(_strip_code_fence(raw_content))
    except json.JSONDecodeError as exc:
        raise AIGenerationError("AI returned malformed JSON.") from exc


def _chat_json(system_prompt: str, user_prompt: str, retries: int = 2) -> dict[str, Any]:
    model = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
    last_error: Exception | None = None
    client = _openai_client()
    for _ in range(retries + 1):
        try:
            response = client.chat.completions.create(
                model=model,
                temperature=0.4,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            )
            content = response.choices[0].message.content or "{}"
            return _safe_parse_json(content)
        except Exception as exc:  # noqa: BLE001
            last_error = exc
    raise AIGenerationError(f"OpenAI request failed: {last_error}")


def _base_session(home_exercises: list[dict[str, Any]], day: int, focus: str) -> dict[str, Any]:
    return {
        "day": day,
        "focus": focus,
        "estimated_duration_minutes": 45,
        "exercises": deepcopy(home_exercises),
    }


def build_fallback_plan(profile: WorkoutProfile, weekly_focus: str = "Fallback Home Progression") -> dict[str, Any]:
    has_bands = bool(profile.equipment_available.get("resistance_bands"))
    has_dumbbells = bool(profile.equipment_available.get("dumbbells"))
    has_pullup_bar = bool(profile.equipment_available.get("pull_up_bar"))

    push = [
        {"name": "Push-ups", "sets": 4, "reps": "8-15", "rest_seconds": 60, "progression_note": "Add reps weekly."},
        {"name": "Pike Push-ups", "sets": 3, "reps": "6-12", "rest_seconds": 75, "progression_note": "Slow 3-second lowering."},
    ]
    pull = [
        {"name": "Doorframe Rows", "sets": 4, "reps": "8-12", "rest_seconds": 60, "progression_note": "Pause at top 1 second."},
        {"name": "Reverse Snow Angels", "sets": 3, "reps": "12-20", "rest_seconds": 45, "progression_note": "Control tempo."},
    ]
    legs = [
        {"name": "Bodyweight Squats", "sets": 4, "reps": "12-20", "rest_seconds": 60, "progression_note": "Add tempo 3-1-1."},
        {"name": "Reverse Lunges", "sets": 3, "reps": "10-14/leg", "rest_seconds": 60, "progression_note": "Increase range each week."},
    ]
    core = [
        {"name": "Plank", "sets": 3, "reps": "30-60 sec", "rest_seconds": 45, "progression_note": "Add 5 seconds weekly."},
        {"name": "Dead Bug", "sets": 3, "reps": "10-14/side", "rest_seconds": 45, "progression_note": "Keep lower back flat."},
    ]

    if has_pullup_bar:
        pull.insert(
            0,
            {"name": "Pull-ups or Assisted Pull-ups", "sets": 4, "reps": "4-10", "rest_seconds": 90, "progression_note": "Add one rep per week."},
        )
    if has_bands:
        push.append(
            {"name": "Band Chest Press", "sets": 3, "reps": "10-15", "rest_seconds": 60, "progression_note": "Step farther for tension."}
        )
    if has_dumbbells:
        legs.append(
            {"name": "Goblet Squat", "sets": 4, "reps": "8-12", "rest_seconds": 75, "progression_note": "Increase load slowly."}
        )

    templates = [
        _base_session(push + core, 1, "Push + Core"),
        _base_session(pull + core, 2, "Pull + Core"),
        _base_session(legs + core, 3, "Legs + Conditioning"),
        _base_session(push + pull, 4, "Upper Body Balance"),
        _base_session(legs + core, 5, "Lower Body + Core"),
    ]
    return {
        "weekly_focus": weekly_focus,
        "sessions": templates[: profile.available_days_per_week],
    }


def generate_initial_plan(profile: WorkoutProfile) -> dict[str, Any]:
    payload = {
        "goal": profile.fitness_goal,
        "experience_level": profile.experience_level,
        "available_days": profile.available_days_per_week,
        "equipment_available": profile.equipment_available,
        "hard_constraints": [
            "Home workouts only",
            "No gym machines",
            "No barbell or heavy equipment",
            "Allow bodyweight/resistance bands/dumbbells optional/pull-up bar optional",
        ],
    }
    try:
        plan = _chat_json(INITIAL_SYSTEM_PROMPT, json.dumps(payload))
        return validate_plan_payload(plan, profile.available_days_per_week)
    except AIGenerationError:
        return build_fallback_plan(profile)


def generate_adaptive_plan(
    profile: WorkoutProfile,
    previous_plan: dict[str, Any],
    performance_logs: list[dict[str, Any]],
    avg_difficulty: float,
) -> dict[str, Any]:
    payload = {
        "goal": profile.fitness_goal,
        "experience_level": profile.experience_level,
        "available_days": profile.available_days_per_week,
        "equipment_available": profile.equipment_available,
        "previous_workout_plan": previous_plan,
        "performance_logs": performance_logs,
        "fatigue_score": round(profile.fatigue_score, 2),
        "perceived_difficulty_average": round(avg_difficulty, 2),
        "hard_constraints": [
            "Home workouts only",
            "No gym machines",
            "No barbell or heavy equipment",
        ],
    }
    try:
        plan = _chat_json(ADAPTIVE_UPDATE_SYSTEM_PROMPT, json.dumps(payload))
        return validate_plan_payload(plan, profile.available_days_per_week)
    except AIGenerationError:
        return build_fallback_plan(profile, weekly_focus="Adaptive Deload Fallback")
