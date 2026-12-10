from django.urls import path

from .views import MemoryWeatherView, PlanSettingsView, PlanWeatherView, YearWeatherView

urlpatterns = [
    path('weather/plans/<int:pk>/', PlanWeatherView.as_view()),
    path('weather/plans/<int:pk>/settings/', PlanSettingsView.as_view()),
    path('weather/memories/<int:pk>/', MemoryWeatherView.as_view()),
    path('weather/year/<int:year>/', YearWeatherView.as_view()),
]
