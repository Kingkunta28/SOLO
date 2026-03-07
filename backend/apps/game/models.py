from django.conf import settings
from django.db import models


class Profile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    level = models.PositiveIntegerField(default=1)
    xp = models.PositiveIntegerField(default=0)
    total_xp_earned = models.PositiveIntegerField(default=0)
    strength = models.PositiveIntegerField(default=10)
    intelligence = models.PositiveIntegerField(default=10)
    focus = models.PositiveIntegerField(default=10)
    discipline = models.PositiveIntegerField(default=10)
    energy = models.PositiveIntegerField(default=10)
    impulse_control = models.PositiveIntegerField(default=10)
    retention_streak = models.PositiveIntegerField(default=0)
    longest_streak = models.PositiveIntegerField(default=0)
    shadow_level = models.PositiveIntegerField(default=0)
    weekly_completed = models.PositiveIntegerField(default=0)
    last_quest_generation = models.DateField(null=True, blank=True)
    last_weekly_reset = models.DateField(null=True, blank=True)
    last_retention_update = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Profile<{self.user.username}>"


class XPHistory(models.Model):
    SOURCE_QUEST = "quest"
    SOURCE_WEEKLY_BOSS = "weekly_boss"
    SOURCE_MANUAL = "manual"
    SOURCE_CHOICES = (
        (SOURCE_QUEST, "Quest"),
        (SOURCE_WEEKLY_BOSS, "Weekly Boss"),
        (SOURCE_MANUAL, "Manual"),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="xp_history")
    delta = models.IntegerField()
    total_xp = models.PositiveIntegerField()
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES, default=SOURCE_MANUAL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at",)


class Quest(models.Model):
    STAT_STRENGTH = "strength"
    STAT_INTELLIGENCE = "intelligence"
    STAT_FOCUS = "focus"
    STAT_DISCIPLINE = "discipline"
    STAT_ENERGY = "energy"
    STAT_IMPULSE = "impulse_control"
    STAT_CHOICES = (
        (STAT_STRENGTH, "Strength"),
        (STAT_INTELLIGENCE, "Intelligence"),
        (STAT_FOCUS, "Focus"),
        (STAT_DISCIPLINE, "Discipline"),
        (STAT_ENERGY, "Energy"),
        (STAT_IMPULSE, "Impulse Control"),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="quests")
    title = models.CharField(max_length=255)
    xp_reward = models.PositiveIntegerField(default=30)
    stat_reward = models.CharField(max_length=30, choices=STAT_CHOICES)
    completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    quest_date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at",)
        unique_together = ("user", "title", "quest_date")


class Reflection(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reflections")
    trigger_text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)


class Badge(models.Model):
    CATEGORY_LEVEL = "level"
    CATEGORY_STREAK = "streak"
    CATEGORY_QUESTS = "quests"
    CATEGORY_WORKOUTS = "workouts"
    CATEGORY_WEEKLY_BOSS = "weekly_boss"
    CATEGORY_CHOICES = (
        (CATEGORY_LEVEL, "Level"),
        (CATEGORY_STREAK, "Streak"),
        (CATEGORY_QUESTS, "Quests"),
        (CATEGORY_WORKOUTS, "Workouts"),
        (CATEGORY_WEEKLY_BOSS, "Weekly Boss"),
    )

    TYPE_LEVEL = "level"
    TYPE_STREAK = "streak"
    TYPE_QUESTS = "quests"
    TYPE_WORKOUTS = "workouts"
    TYPE_WEEKLY_BOSS = "weekly_boss"
    REQUIREMENT_TYPE_CHOICES = (
        (TYPE_LEVEL, "Level"),
        (TYPE_STREAK, "Streak"),
        (TYPE_QUESTS, "Quests"),
        (TYPE_WORKOUTS, "Workouts"),
        (TYPE_WEEKLY_BOSS, "Weekly Boss"),
    )

    name = models.CharField(max_length=120, unique=True)
    description = models.TextField()
    icon = models.CharField(max_length=64)
    category = models.CharField(max_length=32, choices=CATEGORY_CHOICES)
    requirement_type = models.CharField(max_length=32, choices=REQUIREMENT_TYPE_CHOICES)
    requirement_value = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("requirement_value", "name")

    def __str__(self):
        return f"Badge<{self.name}>"


class UserBadge(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="user_badges")
    badge = models.ForeignKey(Badge, on_delete=models.CASCADE, related_name="user_badges")
    unlocked_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "badge")
        ordering = ("-unlocked_at",)

    def __str__(self):
        return f"UserBadge<{self.user.username}:{self.badge.name}>"
