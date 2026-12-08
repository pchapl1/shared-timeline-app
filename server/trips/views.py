from django.db import transaction
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Trip, TripBooking, TripIdea, TripIdeaComment, TripIdeaHeart
from .serializers import (
    IdeaScheduleSerializer,
    ReorderSerializer,
    TripBookingSerializer,
    TripIdeaCommentSerializer,
    TripIdeaSerializer,
    TripSerializer,
)


class TripViewSet(viewsets.ModelViewSet):
    serializer_class = TripSerializer

    def get_queryset(self):
        # Users can only see trips for circles they belong to.
        return Trip.objects.filter(
            circle__members__user=self.request.user
        ).distinct()

    def perform_create(self, serializer):
        # created_by should always come from the authenticated user,
        # not from frontend-submitted data.
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=['post'])
    def reorder(self, request, pk=None):
        """Save the order of one itinerary day. Anyone on the trip can."""
        trip = self.get_object()
        serializer = ReorderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        models = {'idea': TripIdea, 'booking': TripBooking}

        with transaction.atomic():
            for position, item in enumerate(serializer.validated_data['items']):
                updated = models[item['type']].objects.filter(
                    trip=trip,
                    id=item['id']
                ).update(day_order=position)

                if not updated:
                    transaction.set_rollback(True)
                    return Response(
                        {'detail': f"No {item['type']} {item['id']} on this trip."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

        return Response({'ok': True})


class IsCreatorOrReadOnly(permissions.BasePermission):
    """Anyone in the circle can read; only the person who added it edits."""

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.created_by_id == request.user.id


class TripChildViewSet(viewsets.ModelViewSet):
    """Shared behaviour for things that belong to a trip (?trip=<id>)."""

    model = None
    # Actions anyone in the circle can use, not only the creator.
    shared_actions = ()

    def get_permissions(self):
        if self.action in self.shared_actions:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated(), IsCreatorOrReadOnly()]

    def get_queryset(self):
        queryset = self.model.objects.filter(
            trip__circle__members__user=self.request.user
        ).distinct()

        trip_id = self.request.query_params.get('trip')
        if trip_id:
            queryset = queryset.filter(trip_id=trip_id)

        return queryset

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class TripIdeaViewSet(TripChildViewSet):
    model = TripIdea
    serializer_class = TripIdeaSerializer
    shared_actions = ('heart', 'schedule', 'done')

    @action(detail=True, methods=['post'])
    def schedule(self, request, pk=None):
        """Put an idea on a day (and time), or take it off with date=null."""
        idea = self.get_object()
        data = IdeaScheduleSerializer(data=request.data)
        data.is_valid(raise_exception=True)

        idea.scheduled_date = data.validated_data['date']
        idea.scheduled_time = (
            data.validated_data.get('time') if idea.scheduled_date else None
        )
        idea.day_order = None
        idea.save(update_fields=['scheduled_date', 'scheduled_time', 'day_order'])

        return Response(self.get_serializer(idea).data)

    @action(detail=True, methods=['post'])
    def done(self, request, pk=None):
        """Toggle whether an idea has been done."""
        idea = self.get_object()

        if idea.done_at:
            idea.done_at = None
            idea.done_by = None
        else:
            idea.done_at = timezone.now()
            idea.done_by = request.user

        idea.save(update_fields=['done_at', 'done_by'])
        return Response(self.get_serializer(idea).data)

    @action(detail=True, methods=['post'])
    def heart(self, request, pk=None):
        """Toggle the current user's heart on an idea."""
        idea = self.get_object()

        existing = TripIdeaHeart.objects.filter(
            idea=idea,
            user=request.user
        )

        if existing.exists():
            existing.delete()
        else:
            TripIdeaHeart.objects.create(idea=idea, user=request.user)

        serializer = self.get_serializer(idea)
        return Response(serializer.data)


class TripBookingViewSet(TripChildViewSet):
    model = TripBooking
    serializer_class = TripBookingSerializer


class IsAuthorOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.user_id == request.user.id


class TripIdeaCommentViewSet(viewsets.ModelViewSet):
    serializer_class = TripIdeaCommentSerializer
    permission_classes = [permissions.IsAuthenticated, IsAuthorOrReadOnly]
    http_method_names = ['get', 'post', 'delete']

    def get_queryset(self):
        queryset = TripIdeaComment.objects.filter(
            idea__trip__circle__members__user=self.request.user
        ).select_related('user').distinct()

        idea_id = self.request.query_params.get('idea')
        if idea_id:
            queryset = queryset.filter(idea_id=idea_id)

        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
