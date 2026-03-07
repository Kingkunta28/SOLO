from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.game.views import (
    BadgeListAPIView,
    DashboardAPIView,
    ProfileAPIView,
    QuestViewSet,
    ReflectionViewSet,
    RegisterAPIView,
    RetentionRelapseAPIView,
)

router = DefaultRouter()
router.register(r"quests", QuestViewSet, basename="quest")
router.register(r"reflections", ReflectionViewSet, basename="reflection")

urlpatterns = [
    path("auth/register/", RegisterAPIView.as_view(), name="register"),
    path("profile/", ProfileAPIView.as_view(), name="profile"),
    path("badges/", BadgeListAPIView.as_view(), name="badges"),
    path("dashboard/", DashboardAPIView.as_view(), name="dashboard"),
    path("retention/relapse/", RetentionRelapseAPIView.as_view(), name="retention-relapse"),
    path("", include(router.urls)),
]
