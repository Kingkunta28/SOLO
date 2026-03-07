from __future__ import annotations

from typing import Any

from django.core.cache import cache
from django.db.models import QuerySet

from apps.adaptive_workouts.models import PerformanceLog
from apps.game.models import Badge, Profile, Quest, UserBadge

CACHE_TTL_SECONDS = 120


def invalidate_badge_cache(user_id: int) -> None:
    cache.delete(f"badge-list:{user_id}")


def _unlock_for_requirement(user, requirement_type: str, current_value: int) -> list[UserBadge]:
    candidate_badges = Badge.objects.filter(
        requirement_type=requirement_type,
        requirement_value__lte=current_value,
    )
    if not candidate_badges.exists():
        return []

    unlocked_badge_ids = set(
        UserBadge.objects.filter(user=user, badge__in=candidate_badges).values_list("badge_id", flat=True)
    )
    to_create = [
        UserBadge(user=user, badge=badge)
        for badge in candidate_badges
        if badge.id not in unlocked_badge_ids
    ]
    if not to_create:
        return []
    UserBadge.objects.bulk_create(to_create, ignore_conflicts=True)
    created = list(UserBadge.objects.filter(user=user, badge__in=[item.badge for item in to_create]).select_related("badge"))
    invalidate_badge_cache(user.id)
    return created


def check_level_badges(user) -> list[UserBadge]:
    profile, _ = Profile.objects.get_or_create(user=user)
    return _unlock_for_requirement(user, Badge.TYPE_LEVEL, profile.level)


def check_streak_badges(user) -> list[UserBadge]:
    profile, _ = Profile.objects.get_or_create(user=user)
    return _unlock_for_requirement(user, Badge.TYPE_STREAK, profile.retention_streak)


def check_quest_badges(user) -> list[UserBadge]:
    completed_count = Quest.objects.filter(user=user, completed=True).count()
    return _unlock_for_requirement(user, Badge.TYPE_QUESTS, completed_count)


def check_workout_badges(user) -> list[UserBadge]:
    completed_count = PerformanceLog.objects.filter(user=user).count()
    return _unlock_for_requirement(user, Badge.TYPE_WORKOUTS, completed_count)


def check_weekly_boss_badges(user) -> list[UserBadge]:
    profile, _ = Profile.objects.get_or_create(user=user)
    return _unlock_for_requirement(user, Badge.TYPE_WEEKLY_BOSS, profile.weekly_completed)


def _current_value_for_requirement(user, requirement_type: str, profile: Profile) -> int:
    if requirement_type == Badge.TYPE_LEVEL:
        return profile.level
    if requirement_type == Badge.TYPE_STREAK:
        return profile.retention_streak
    if requirement_type == Badge.TYPE_QUESTS:
        return Quest.objects.filter(user=user, completed=True).count()
    if requirement_type == Badge.TYPE_WORKOUTS:
        return PerformanceLog.objects.filter(user=user).count()
    if requirement_type == Badge.TYPE_WEEKLY_BOSS:
        return profile.weekly_completed
    return 0


def _serialize_badge(user_badge_map: dict[int, UserBadge], badge: Badge, current_value: int) -> dict[str, Any]:
    unlocked_badge = user_badge_map.get(badge.id)
    return {
        "id": badge.id,
        "name": badge.name,
        "description": badge.description,
        "icon": badge.icon,
        "category": badge.category,
        "requirement_type": badge.requirement_type,
        "requirement_value": badge.requirement_value,
        "progress_current": min(current_value, badge.requirement_value),
        "progress_total": badge.requirement_value,
        "unlocked": unlocked_badge is not None,
        "unlocked_at": unlocked_badge.unlocked_at if unlocked_badge else None,
    }


def _next_locked_badge(locked_badges: list[dict[str, Any]]) -> dict[str, Any] | None:
    if not locked_badges:
        return None
    ranked = sorted(
        locked_badges,
        key=lambda item: (item["requirement_value"] - item["progress_current"], item["requirement_value"]),
    )
    return ranked[0]


def badge_payload_for_user(user) -> dict[str, Any]:
    cache_key = f"badge-list:{user.id}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    profile, _ = Profile.objects.get_or_create(user=user)
    all_badges: QuerySet[Badge] = Badge.objects.all().order_by("category", "requirement_value")
    unlocked_badges = UserBadge.objects.filter(user=user).select_related("badge")
    unlocked_map = {user_badge.badge_id: user_badge for user_badge in unlocked_badges}

    unlocked = []
    locked = []
    for badge in all_badges:
        current_value = _current_value_for_requirement(user, badge.requirement_type, profile)
        serialized = _serialize_badge(unlocked_map, badge, current_value)
        if serialized["unlocked"]:
            unlocked.append(serialized)
        else:
            locked.append(serialized)

    unlocked.sort(key=lambda item: item["unlocked_at"], reverse=True)
    locked.sort(key=lambda item: (item["requirement_value"] - item["progress_current"], item["requirement_value"]))
    latest = unlocked[0] if unlocked else None
    next_badge = _next_locked_badge(locked)

    payload = {
        "unlocked": unlocked,
        "locked": locked,
        "summary": {
            "total_unlocked": len(unlocked),
            "total_badges": len(unlocked) + len(locked),
            "latest_unlocked": latest,
            "next_badge": next_badge,
        },
    }
    cache.set(cache_key, payload, CACHE_TTL_SECONDS)
    return payload
