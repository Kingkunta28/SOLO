from django.contrib.auth.models import User
from rest_framework import serializers

from apps.game.models import Badge, Profile, Quest, Reflection, XPHistory
from apps.game.services.badges import ALL_BADGES
from apps.game.services.progression import rank_for_level, xp_required_for_level


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ("id", "username", "email", "password")

    def create(self, validated_data):
        return User.objects.create_user(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            password=validated_data["password"],
        )


class XPHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = XPHistory
        fields = ("id", "delta", "total_xp", "source", "created_at")


class BadgeStateSerializer(serializers.Serializer):
    name = serializers.CharField()
    unlocked = serializers.BooleanField()
    unlocked_at = serializers.DateTimeField(allow_null=True)


class BadgeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Badge
        fields = ("id", "name", "unlocked_at")


class ProfileSerializer(serializers.ModelSerializer):
    rank = serializers.SerializerMethodField()
    xp_required = serializers.SerializerMethodField()
    xp_progress_percent = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = (
            "level",
            "xp",
            "total_xp_earned",
            "rank",
            "xp_required",
            "xp_progress_percent",
            "strength",
            "intelligence",
            "focus",
            "discipline",
            "energy",
            "impulse_control",
            "retention_streak",
            "longest_streak",
            "shadow_level",
            "weekly_completed",
            "created_at",
        )

    def get_rank(self, obj):
        return rank_for_level(obj.level)

    def get_xp_required(self, obj):
        return xp_required_for_level(obj.level)

    def get_xp_progress_percent(self, obj):
        required = xp_required_for_level(obj.level)
        return round((obj.xp / required) * 100, 2) if required else 0


class QuestSerializer(serializers.ModelSerializer):
    class Meta:
        model = Quest
        fields = (
            "id",
            "title",
            "xp_reward",
            "stat_reward",
            "completed",
            "completed_at",
            "quest_date",
            "created_at",
        )


class ReflectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Reflection
        fields = ("id", "trigger_text", "created_at")


class RelapseSerializer(serializers.Serializer):
    trigger_text = serializers.CharField(max_length=1200)

    def validate_trigger_text(self, value):
        text = value.strip()
        if len(text) < 4:
            raise serializers.ValidationError("Reflection text is too short.")
        return text


class DashboardSerializer(serializers.Serializer):
    profile = ProfileSerializer()
    daily_quests = QuestSerializer(many=True)
    reflections = ReflectionSerializer(many=True)
    xp_history = XPHistorySerializer(many=True)
    badges = BadgeStateSerializer(many=True)
    weekly_goal = serializers.IntegerField()

    @staticmethod
    def badge_state_for_user(user):
        unlocked = {b.name: b for b in user.badges.all()}
        state = []
        for badge_name in ALL_BADGES:
            badge = unlocked.get(badge_name)
            state.append(
                {
                    "name": badge_name,
                    "unlocked": badge is not None,
                    "unlocked_at": badge.unlocked_at if badge else None,
                }
            )
        return state
