from rest_framework import serializers

from apps.adaptive_workouts.models import WorkoutPlan, WorkoutProfile, WorkoutSession


class WorkoutProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkoutProfile
        fields = (
            "id",
            "fitness_goal",
            "experience_level",
            "available_days_per_week",
            "equipment_available",
            "current_phase",
            "fatigue_score",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("current_phase", "fatigue_score", "created_at", "updated_at")

    def validate_available_days_per_week(self, value):
        if value < 2 or value > 7:
            raise serializers.ValidationError("available_days_per_week must be between 2 and 7.")
        return value

    def validate_equipment_available(self, value):
        required = ("bodyweight", "resistance_bands", "dumbbells", "pull_up_bar")
        if not isinstance(value, dict):
            raise serializers.ValidationError("equipment_available must be a JSON object.")
        normalized = {key: bool(value.get(key, False)) for key in required}
        normalized["bodyweight"] = True
        return normalized


class WorkoutExerciseSerializer(serializers.Serializer):
    name = serializers.CharField()
    sets = serializers.IntegerField(min_value=1, max_value=12)
    reps = serializers.CharField()
    rest_seconds = serializers.IntegerField(min_value=0, max_value=300)
    progression_note = serializers.CharField(allow_blank=True, required=False)


class WorkoutSessionSerializer(serializers.ModelSerializer):
    exercises = WorkoutExerciseSerializer(many=True)

    class Meta:
        model = WorkoutSession
        fields = (
            "id",
            "day_number",
            "exercises",
            "completed",
            "performance_log",
            "created_at",
        )


class WorkoutPlanSerializer(serializers.ModelSerializer):
    sessions = WorkoutSessionSerializer(many=True, read_only=True)

    class Meta:
        model = WorkoutPlan
        fields = ("id", "week_number", "generated_plan", "sessions", "created_at")


class PerformedExerciseSerializer(serializers.Serializer):
    name = serializers.CharField()
    completed_sets = serializers.ListField(
        child=serializers.IntegerField(min_value=0, max_value=100),
        required=False,
        default=list,
    )


class CompleteWorkoutSessionSerializer(serializers.Serializer):
    perceived_difficulty = serializers.IntegerField(min_value=1, max_value=10)
    notes = serializers.CharField(allow_blank=True, required=False, default="")
    performed_exercises = PerformedExerciseSerializer(many=True, required=False, default=list)


class WorkoutDashboardSerializer(serializers.Serializer):
    profile = WorkoutProfileSerializer()
    has_active_plan = serializers.BooleanField()
    current_week = serializers.IntegerField()
    phase = serializers.IntegerField()
    weekly_progress_percent = serializers.FloatField()
    adaptive_status = serializers.CharField()
    sessions = WorkoutSessionSerializer(many=True)
    charts = serializers.JSONField()

