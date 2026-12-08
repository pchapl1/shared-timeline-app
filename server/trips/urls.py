from rest_framework.routers import DefaultRouter

from .views import (
    TripBookingViewSet,
    TripIdeaCommentViewSet,
    TripIdeaViewSet,
    TripViewSet,
)

router = DefaultRouter()
router.register(r'trips', TripViewSet, basename='trip')
router.register(r'trip-ideas', TripIdeaViewSet, basename='trip-idea')
router.register(r'trip-bookings', TripBookingViewSet, basename='trip-booking')

router.register(
    r'trip-idea-comments',
    TripIdeaCommentViewSet,
    basename='trip-idea-comment'
)

urlpatterns = router.urls
