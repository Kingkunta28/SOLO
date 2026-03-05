import random
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from apps.game.models import Badge, Profile, Quest, XPHistory
from apps.game.services.progression import add_xp, maybe_award_weekly_boss

DAILY_QUEST_POOL = [
    "Train your focus for 25 minutes without distractions",
    "Do a 30-minute body workout",
    "Read and summarize 10 pages of a growth-focused book",
    "Complete your hardest task before noon",
    "Write a plan for tomorrow and execute one key step today",
    "Meditate for 15 minutes and log your attention quality",
    "Hydrate and avoid sugar for the entire day",
    "Spend 45 minutes on deep work with notifications off",
    "Walk 8,000+ steps and track your pace",
    "Complete a 20-minute mobility flow",
    "Hold a 60-second plank and two 30-second side planks",
    "Do 100 total reps of a core exercise across the day",
    "Prepare all meals with zero junk snacks",
    "Stretch for 10 minutes after work",
    "Do a 15-minute resistance band routine",
    "Complete 4 rounds of push-ups, squats, and lunges",
    "Practice breathwork for 8 minutes before sleep",
    "Journal your top 3 wins and 1 lesson",
    "Finish one postponed task you have avoided",
    "Read for 30 minutes with phone in another room",
    "Do 50 total pull movements using bands or rows",
    "Run or brisk walk for 25 minutes continuously",
    "Execute a 10-minute no-rest bodyweight finisher",
    "Spend 20 minutes planning the next 7 days",
    "Do 5 sets of explosive jumps with full recovery",
    "Take a cold shower and log your mental state after",
    "Practice posture drills for 12 minutes",
    "Do a full lower-body session at home",
    "Complete a full upper-body session at home",
    "Do a zero-distraction morning routine for 60 minutes",
    "Replace social media time with 30 minutes of skill practice",
    "Finish your day with a 15-minute recovery routine",
]
DAILY_QUESTS_PER_DAY = 5


def _apply_shadow_penalty_for_previous_day(profile: Profile, today):
    previous_date = today - timedelta(days=1)
    incomplete_exists = Quest.objects.filter(user=profile.user, quest_date=previous_date, completed=False).exists()
    if incomplete_exists:
        profile.shadow_level += 1
        profile.save(update_fields=["shadow_level"])


def generate_daily_quests_for_user(user):
    today = timezone.now().date()
    profile, _ = Profile.objects.get_or_create(user=user)

    if profile.last_quest_generation == today:
        return Quest.objects.filter(user=user, quest_date=today).order_by("created_at")

    _apply_shadow_penalty_for_previous_day(profile, today)

    existing_today = list(Quest.objects.filter(user=user, quest_date=today).order_by("created_at"))
    if len(existing_today) >= DAILY_QUESTS_PER_DAY:
        profile.last_quest_generation = today
        profile.save(update_fields=["last_quest_generation"])
        return existing_today[:DAILY_QUESTS_PER_DAY]

    needed = DAILY_QUESTS_PER_DAY - len(existing_today)
    titles = random.sample(DAILY_QUEST_POOL, needed)
    stat_choices = [choice[0] for choice in Quest.STAT_CHOICES]
    created = list(existing_today)
    for i in range(needed):
        created.append(
            Quest.objects.create(
                user=user,
                title=titles[i],
                xp_reward=random.choice([25, 30, 35, 40]),
                stat_reward=random.choice(stat_choices),
                quest_date=today,
            )
        )
    profile.last_quest_generation = today
    profile.save(update_fields=["last_quest_generation"])
    return created[:DAILY_QUESTS_PER_DAY]


@transaction.atomic
def complete_quest_for_user(user, quest: Quest):
    if quest.user_id != user.id:
        raise ValueError("Quest does not belong to user.")
    if quest.completed:
        return quest, False

    quest.completed = True
    quest.completed_at = timezone.now()
    quest.save(update_fields=["completed", "completed_at"])

    profile, _ = Profile.objects.get_or_create(user=user)
    setattr(profile, quest.stat_reward, getattr(profile, quest.stat_reward) + 2)
    profile.weekly_completed += 1
    profile.save(update_fields=[quest.stat_reward, "weekly_completed"])

    add_xp(profile, quest.xp_reward, XPHistory.SOURCE_QUEST)

    completed_count = Quest.objects.filter(user=user, completed=True).count()
    if completed_count >= 10:
        Badge.objects.get_or_create(user=user, name="10 Quests Completed")

    maybe_award_weekly_boss(profile)
    return quest, True
