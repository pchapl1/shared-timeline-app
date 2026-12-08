from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import PassportViewSet, PlacesBeenView, ResidenceViewSet, StayViewSet, VisaRulesView

router = DefaultRouter()
router.register(r'passports', PassportViewSet, basename='passport')
router.register(r'residences', ResidenceViewSet, basename='residence')
router.register(r'stays', StayViewSet, basename='stay')

urlpatterns = [
    path('visa-rules/', VisaRulesView.as_view(), name='visa-rules'),
    path('places-been/', PlacesBeenView.as_view(), name='places-been'),
] + router.urls
