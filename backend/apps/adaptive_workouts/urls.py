from django.urls import path

from apps.adaptive_workouts.views import (
    CurrentWorkoutPlanAPIView,
    DailyWorkoutAPIView,
    InitializeWorkoutPlanAPIView,
    WorkoutDashboardAPIView,
    WorkoutProfileAPIView,
    WorkoutSessionCompleteAPIView,
)

urlpatterns = [
    path("profile/", WorkoutProfileAPIView.as_view(), name="workout-profile"),
    path("initialize/", InitializeWorkoutPlanAPIView.as_view(), name="workout-plan-initialize"),
    path("plan/current/", CurrentWorkoutPlanAPIView.as_view(), name="workout-current-plan"),
    path("daily/", DailyWorkoutAPIView.as_view(), name="workout-daily"),
    path("dashboard/", WorkoutDashboardAPIView.as_view(), name="workout-dashboard"),
    path("sessions/<int:session_id>/complete/", WorkoutSessionCompleteAPIView.as_view(), name="workout-session-complete"),
]
