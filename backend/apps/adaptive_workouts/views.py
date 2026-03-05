from datetime import timedelta

from django.db import IntegrityError
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.adaptive_workouts.models import WorkoutProfile, WorkoutSession
from apps.adaptive_workouts.serializers import (
    CompleteWorkoutSessionSerializer,
    WorkoutDashboardSerializer,
    WorkoutPlanSerializer,
    WorkoutProfileSerializer,
    WorkoutSessionSerializer,
)
from apps.adaptive_workouts.services.adaptive_logic import (
    complete_workout_session,
    create_workout_plan_for_profile,
    dashboard_metrics,
    get_daily_session,
)


class WorkoutProfileAPIView(APIView):
    def get(self, request):
        profile = WorkoutProfile.objects.filter(user=request.user).first()
        if not profile:
            return Response({"detail": "Workout profile not created."}, status=status.HTTP_404_NOT_FOUND)
        return Response(WorkoutProfileSerializer(profile).data)

    def post(self, request):
        profile = WorkoutProfile.objects.filter(user=request.user).first()
        serializer = WorkoutProfileSerializer(instance=profile, data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = serializer.save(user=request.user)
        return Response(WorkoutProfileSerializer(profile).data, status=status.HTTP_201_CREATED)


class InitializeWorkoutPlanAPIView(APIView):
    def post(self, request):
        profile = WorkoutProfile.objects.filter(user=request.user).first()
        if not profile:
            return Response({"detail": "Create workout profile first."}, status=status.HTTP_400_BAD_REQUEST)
        current_plan = profile.workout_plans.first()
        if current_plan:
            return Response(WorkoutPlanSerializer(current_plan).data, status=status.HTTP_200_OK)
        plan = create_workout_plan_for_profile(profile, week_number=1)
        return Response(WorkoutPlanSerializer(plan).data, status=status.HTTP_201_CREATED)


class CurrentWorkoutPlanAPIView(APIView):
    def get(self, request):
        profile = WorkoutProfile.objects.filter(user=request.user).first()
        if not profile:
            return Response({"detail": "Workout profile not found."}, status=status.HTTP_404_NOT_FOUND)
        plan = profile.workout_plans.first()
        if not plan:
            return Response({"detail": "No workout plan generated yet."}, status=status.HTTP_404_NOT_FOUND)
        return Response(WorkoutPlanSerializer(plan).data)


class WorkoutDashboardAPIView(APIView):
    def get(self, request):
        profile = WorkoutProfile.objects.filter(user=request.user).first()
        if not profile:
            return Response({"detail": "Workout profile not found."}, status=status.HTTP_404_NOT_FOUND)
        payload = {
            "profile": WorkoutProfileSerializer(profile).data,
            **dashboard_metrics(profile),
        }
        return Response(WorkoutDashboardSerializer(payload).data)


class DailyWorkoutAPIView(APIView):
    def get(self, request):
        profile = WorkoutProfile.objects.filter(user=request.user).first()
        if not profile:
            return Response({"detail": "Workout profile not found."}, status=status.HTTP_404_NOT_FOUND)
        session = get_daily_session(profile)
        if not session:
            return Response({"detail": "No workout session available for today."}, status=status.HTTP_404_NOT_FOUND)
        now = timezone.localtime()
        next_reset = (now + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
        return Response(
            {
                "current_week": session.workout_plan.week_number,
                "phase": profile.current_phase,
                "fatigue_score": profile.fatigue_score,
                "server_time": now.isoformat(),
                "next_reset_at": next_reset.isoformat(),
                "session": WorkoutSessionSerializer(session).data,
            },
            status=status.HTTP_200_OK,
        )


class WorkoutSessionCompleteAPIView(APIView):
    def post(self, request, session_id: int):
        session = WorkoutSession.objects.filter(
            id=session_id,
            workout_plan__workout_profile__user=request.user,
        ).first()
        if not session:
            return Response({"detail": "Workout session not found."}, status=status.HTTP_404_NOT_FOUND)

        serializer = CompleteWorkoutSessionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            outcome = complete_workout_session(
                session=session,
                perceived_difficulty=serializer.validated_data["perceived_difficulty"],
                notes=serializer.validated_data.get("notes", ""),
                performed_exercises=serializer.validated_data.get("performed_exercises", []),
            )
        except IntegrityError:
            return Response(
                {"detail": "Could not complete session due to data integrity error."},
                status=status.HTTP_409_CONFLICT,
            )
        except Exception as exc:  # noqa: BLE001
            return Response(
                {"detail": f"Workout completion failed: {str(exc)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        refreshed = WorkoutSession.objects.get(id=session.id)
        return Response(
            {
                "session": WorkoutSessionSerializer(refreshed).data,
                "already_completed": outcome["already_completed"],
                "week_completed_now": outcome["week_completed_now"],
                "next_plan_created": outcome["next_plan_created"],
                "adaptive_status": outcome["adaptive_status"],
                "xp_gained": outcome["xp_gained"],
            },
            status=status.HTTP_200_OK,
        )
