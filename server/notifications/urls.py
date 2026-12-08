from rest_framework.routers import DefaultRouter

from django.urls import path

from .views import NotificationViewSet, PushTokenView

router = DefaultRouter()

router.register(
    r'notifications',
    NotificationViewSet,
    basename='notification'
)

urlpatterns = [
    path('push-tokens/', PushTokenView.as_view(), name='push-tokens'),
] + router.urls