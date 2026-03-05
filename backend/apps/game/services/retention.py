from django.utils import timezone

from apps.game.models import Profile, Reflection
from apps.game.services.progression import ensure_badge


def increment_retention_for_today(profile):
    today = timezone.now().date()
    if profile.last_retention_update == today:
        return profile

    if profile.last_retention_update is None:
        profile.retention_streak = max(profile.retention_streak, 1)
    else:
        delta_days = (today - profile.last_retention_update).days
        if delta_days > 0:
            profile.retention_streak += delta_days

    profile.last_retention_update = today
    profile.longest_streak = max(profile.longest_streak, profile.retention_streak)
    profile.save(update_fields=["retention_streak", "longest_streak", "last_retention_update"])

    if profile.retention_streak >= 7:
        ensure_badge(profile.user, "7 Day Retention")
    if profile.retention_streak >= 30:
        ensure_badge(profile.user, "30 Day Retention")
    return profile


def relapse_for_user(user, trigger_text: str):
    profile, _ = Profile.objects.get_or_create(user=user)
    profile.retention_streak = 0
    profile.impulse_control = max(5, profile.impulse_control - 2)
    profile.last_retention_update = timezone.now().date()
    profile.save(update_fields=["retention_streak", "impulse_control", "last_retention_update"])
    Reflection.objects.create(user=user, trigger_text=trigger_text.strip())
    return profile
