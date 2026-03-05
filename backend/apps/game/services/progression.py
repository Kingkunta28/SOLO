import random
from typing import Optional

from django.db import transaction
from django.utils import timezone

from apps.game.models import Badge, Profile, XPHistory
from apps.game.services.badges import ALL_BADGES

LEVEL_STAT_FIELDS = (
    "strength",
    "intelligence",
    "focus",
    "discipline",
    "energy",
    "impulse_control",
)


def xp_required_for_level(level: int) -> int:
    return level * 100


def rank_for_level(level: int) -> str:
    if level >= 50:
        return "Self-Mastered"
    if level >= 30:
        return "Unbreakable"
    if level >= 20:
        return "Disciplined"
    if level >= 10:
        return "Awakened"
    return "Initiate"


def ensure_badge(user, badge_name: str):
    if badge_name not in ALL_BADGES:
        return
    Badge.objects.get_or_create(user=user, name=badge_name)


def _unlock_level_badges(profile: Profile):
    if profile.level >= 2:
        ensure_badge(profile.user, "First Level Up")
    if profile.level >= 10:
        ensure_badge(profile.user, "Level 10")
    if profile.level >= 25:
        ensure_badge(profile.user, "Level 25")
    if profile.level >= 50:
        ensure_badge(profile.user, "Level 50")


@transaction.atomic
def add_xp(profile: Profile, amount: int, source: str = XPHistory.SOURCE_MANUAL) -> Profile:
    profile.xp += amount
    profile.total_xp_earned += amount
    leveled_up = False
    while profile.xp >= xp_required_for_level(profile.level):
        profile.xp -= xp_required_for_level(profile.level)
        profile.level += 1
        leveled_up = True
        field = random.choice(LEVEL_STAT_FIELDS)
        setattr(profile, field, getattr(profile, field) + 3)
    profile.save()

    XPHistory.objects.create(
        user=profile.user,
        delta=amount,
        total_xp=profile.total_xp_earned,
        source=source,
    )

    if leveled_up:
        _unlock_level_badges(profile)
    return profile


def check_and_reset_weekly_if_needed(profile: Profile):
    today = timezone.now().date()
    if profile.last_weekly_reset is None:
        profile.last_weekly_reset = today
        profile.save(update_fields=["last_weekly_reset"])
        return

    last = profile.last_weekly_reset.isocalendar()
    current = today.isocalendar()
    if (last[0], last[1]) != (current[0], current[1]):
        profile.weekly_completed = 0
        profile.last_weekly_reset = today
        profile.save(update_fields=["weekly_completed", "last_weekly_reset"])


def maybe_award_weekly_boss(profile: Profile) -> Optional[Profile]:
    check_and_reset_weekly_if_needed(profile)
    if profile.weekly_completed >= 15:
        add_xp(profile, 200, XPHistory.SOURCE_WEEKLY_BOSS)
        ensure_badge(profile.user, "Weekly Conqueror")
        profile.weekly_completed = 0
        profile.last_weekly_reset = timezone.now().date()
        profile.save(update_fields=["weekly_completed", "last_weekly_reset"])
        return profile
    return None
