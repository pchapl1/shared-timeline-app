from rest_framework.routers import DefaultRouter

from .views import (
    TripBookingViewSet,
    TripBringItemViewSet,
    TripBringSlotViewSet,
    TripIdeaCommentViewSet,
    TripPollViewSet,
    TripIdeaViewSet,
    TripNoteViewSet,
    TripPetViewSet,
    TripPhotoViewSet,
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

router.register(r'trip-bring-slots', TripBringSlotViewSet, basename='trip-bring-slot')
router.register(r'trip-bring-items', TripBringItemViewSet, basename='trip-bring-item')
router.register(r'trip-polls', TripPollViewSet, basename='trip-poll')

router.register(r'trip-pets', TripPetViewSet, basename='trip-pet')
router.register(r'trip-photos', TripPhotoViewSet, basename='trip-photo')
router.register(r'trip-notes', TripNoteViewSet, basename='trip-note')

urlpatterns = router.urls
