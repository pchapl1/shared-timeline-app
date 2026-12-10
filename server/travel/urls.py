from django.urls import path
from rest_framework.routers import DefaultRouter

from .alerts import VisaAlertsView
from .journal import JournalPointsView, JournalView
from .views import PassportViewSet, PlacesBeenView, ResidenceViewSet, StayViewSet, VisaRulesView

router = DefaultRouter()
router.register(r'passports', PassportViewSet, basename='passport')
router.register(r'residences', ResidenceViewSet, basename='residence')
router.register(r'stays', StayViewSet, basename='stay')

urlpatterns = [
    path('visa-rules/', VisaRulesView.as_view(), name='visa-rules'),
    path('journal/', JournalView.as_view(), name='journal'),
    path('journal/points/', JournalPointsView.as_view(), name='journal-points'),
    path('visa-alerts/', VisaAlertsView.as_view(), name='visa-alerts'),
    path('places-been/', PlacesBeenView.as_view(), name='places-been'),
] + router.urls
