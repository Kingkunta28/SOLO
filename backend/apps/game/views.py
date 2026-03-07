from django.contrib.auth.models import User
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.game.models import Profile, Quest
from apps.game.serializers import (
    ProfileSerializer,
    QuestSerializer,
    ReflectionSerializer,
    RegisterSerializer,
    RelapseSerializer,
)
from apps.game.services.badge_service import badge_payload_for_user
from apps.game.services.progression import check_and_reset_weekly_if_needed
from apps.game.services.quests import complete_quest_for_user, generate_daily_quests_for_user
from apps.game.services.retention import increment_retention_for_today, relapse_for_user


class RegisterAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user: User = serializer.save()
        return Response(
            {"id": user.id, "username": user.username, "email": user.email},
            status=status.HTTP_201_CREATED,
        )


class ProfileAPIView(APIView):
    def get(self, request):
        profile, _ = Profile.objects.get_or_create(user=request.user)
        check_and_reset_weekly_if_needed(profile)
        increment_retention_for_today(profile)
        return Response(ProfileSerializer(profile).data)


class DashboardAPIView(APIView):
    def get(self, request):
        profile, _ = Profile.objects.get_or_create(user=request.user)
        increment_retention_for_today(profile)
        check_and_reset_weekly_if_needed(profile)
        daily_quests = generate_daily_quests_for_user(request.user)
        payload = {
            "profile": ProfileSerializer(profile).data,
            "daily_quests": QuestSerializer(daily_quests, many=True).data,
            "reflections": ReflectionSerializer(request.user.reflections.all()[:20], many=True).data,
            "xp_history": [
                {
                    "id": x.id,
                    "delta": x.delta,
                    "total_xp": x.total_xp,
                    "source": x.source,
                    "created_at": x.created_at,
                }
                for x in request.user.xp_history.all().order_by("created_at")
            ],
            "badges": badge_payload_for_user(request.user),
            "weekly_goal": 15,
        }
        return Response(payload)


class BadgeListAPIView(APIView):
    def get(self, request):
        return Response(badge_payload_for_user(request.user), status=status.HTTP_200_OK)


class QuestViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = QuestSerializer

    def get_queryset(self):
        return Quest.objects.filter(user=self.request.user).order_by("-quest_date", "created_at")

    @action(detail=False, methods=["get"], url_path="daily")
    def daily(self, request):
        quests = generate_daily_quests_for_user(request.user)
        return Response(QuestSerializer(quests, many=True).data)

    @action(detail=True, methods=["post"], url_path="complete")
    def complete(self, request, pk=None):
        quest = self.get_object()
        try:
            quest, changed = complete_quest_for_user(request.user, quest)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            {"quest": QuestSerializer(quest).data, "completed_now": changed},
            status=status.HTTP_200_OK,
        )


class RetentionRelapseAPIView(APIView):
    def post(self, request):
        serializer = RelapseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = relapse_for_user(request.user, serializer.validated_data["trigger_text"])
        return Response(ProfileSerializer(profile).data)


class ReflectionViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ReflectionSerializer

    def get_queryset(self):
        return self.request.user.reflections.all()
