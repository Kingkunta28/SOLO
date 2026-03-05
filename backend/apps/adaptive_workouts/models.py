from django.conf import settings
from django.db import models


class WorkoutProfile(models.Model):
    GOAL_MUSCLE_GAIN = "muscle_gain"
    GOAL_FAT_LOSS = "fat_loss"
    GOAL_ENDURANCE = "endurance"
    GOAL_HYBRID = "hybrid"
    GOAL_CHOICES = (
        (GOAL_MUSCLE_GAIN, "Muscle Gain"),
        (GOAL_FAT_LOSS, "Fat Loss"),
        (GOAL_ENDURANCE, "Endurance"),
        (GOAL_HYBRID, "Hybrid"),
    )

    LEVEL_BEGINNER = "beginner"
    LEVEL_INTERMEDIATE = "intermediate"
    LEVEL_ADVANCED = "advanced"
    EXPERIENCE_CHOICES = (
        (LEVEL_BEGINNER, "Beginner"),
        (LEVEL_INTERMEDIATE, "Intermediate"),
        (LEVEL_ADVANCED, "Advanced"),
    )

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="workout_profile",
    )
    fitness_goal = models.CharField(max_length=20, choices=GOAL_CHOICES)
    experience_level = models.CharField(max_length=20, choices=EXPERIENCE_CHOICES)
    available_days_per_week = models.PositiveSmallIntegerField()
    equipment_available = models.JSONField(default=dict)
    current_phase = models.PositiveIntegerField(default=1)
    fatigue_score = models.FloatField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"WorkoutProfile<{self.user.username}>"


class WorkoutPlan(models.Model):
    workout_profile = models.ForeignKey(
        WorkoutProfile,
        on_delete=models.CASCADE,
        related_name="workout_plans",
    )
    week_number = models.PositiveIntegerField()
    generated_plan = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-week_number", "-created_at")
        unique_together = ("workout_profile", "week_number")

    def __str__(self):
        return f"WorkoutPlan<{self.workout_profile.user.username}:week-{self.week_number}>"


class WorkoutSession(models.Model):
    workout_plan = models.ForeignKey(
        WorkoutPlan,
        on_delete=models.CASCADE,
        related_name="sessions",
    )
    day_number = models.PositiveSmallIntegerField()
    exercises = models.JSONField(default=list)
    completed = models.BooleanField(default=False)
    performance_log = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("day_number", "id")
        unique_together = ("workout_plan", "day_number")

    def __str__(self):
        return f"WorkoutSession<plan-{self.workout_plan_id}:day-{self.day_number}>"


class PerformanceLog(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="performance_logs",
    )
    date = models.DateField()
    total_sets = models.PositiveIntegerField(default=0)
    total_reps = models.PositiveIntegerField(default=0)
    perceived_difficulty = models.PositiveSmallIntegerField()
    notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-date", "-created_at")

