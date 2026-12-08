"""GET  /api/weather/plans/<id>/            weather for a trip or gathering
PATCH /api/weather/plans/<id>/settings/   {outdoors, rain_plan} (gatherings)
GET  /api/weather/memories/<id>/         the weather a memory had
GET  /api/weather/year/<year>/           weather stats for Your year"""

from django.shortcuts import get_object_or_404
from rest_framework import permissions, serializers
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from memories.models import Memory
from trips.access import is_circle_member, visible_trips

from . import kit, service
from .models import PlanWeather


class PlanWeatherView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        trip = get_object_or_404(visible_trips(request.user), pk=pk)
        return Response(service.plan_weather(trip))


class SettingsSerializer(serializers.Serializer):
    outdoors = serializers.BooleanField(required=False)
    rain_plan = serializers.CharField(required=False, allow_blank=True, max_length=300)


class PlanSettingsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        trip = get_object_or_404(visible_trips(request.user), pk=pk)
        if not is_circle_member(trip, request.user):
            raise PermissionDenied('Guests can’t change this plan.')
        data = SettingsSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        s, _ = PlanWeather.objects.get_or_create(trip=trip)
        for k, v in data.validated_data.items():
            setattr(s, k, v.strip() if isinstance(v, str) else v)
        s.save()
        return Response(service.plan_weather(trip))


class MemoryWeatherView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        memory = get_object_or_404(Memory.objects.filter(circle__members__user=request.user).distinct(), pk=pk)
        return Response({'weather': service.memory_weather(memory), 'attribution_url': kit.ATTRIBUTION_URL})


class YearWeatherView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, year):
        return Response(service.year_stats(request.user, year))
