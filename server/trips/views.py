from django.db import transaction
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from django.contrib.auth.models import User

from .access import is_circle_member, visible_trips
from .models import (
    Trip,
    TripAttendee,
    TripBooking,
    TripBringItem,
    TripBringSlot,
    TripIdea,
    TripIdeaComment,
    TripIdeaHeart,
    TripNote,
    TripPet,
    TripPhoto,
    TripPoll,
    TripPollVote,
)
from .serializers import (
    BringItemSerializer,
    BringSlotSerializer,
    HikedSerializer,
    IdeaScheduleSerializer,
    InviteSerializer,
    PollSerializer,
    ReorderSerializer,
    RsvpSerializer,
    VoteSerializer,
    TripBookingSerializer,
    TripIdeaCommentSerializer,
    TripIdeaSerializer,
    TripNoteSerializer,
    TripPetSerializer,
    TripPhotoSerializer,
    TripSerializer,
)
from .sits import plan_sits, push_sit_change
from .hikes import hike_stats, pick_hike, same_home


class TripViewSet(viewsets.ModelViewSet):
    serializer_class = TripSerializer

    def get_queryset(self):
        # Plans in your circles, plus gatherings you're a guest at.
        return visible_trips(self.request.user)

    def _require_member(self, trip):
        # Guests can look and RSVP, but only circle members change the plan.
        if not is_circle_member(trip, self.request.user):
            raise PermissionDenied('Guests can’t change this plan.')

    def perform_update(self, serializer):
        self._require_member(serializer.instance)
        trip = serializer.instance
        before = {f: getattr(trip, f) for f in ('start_date', 'end_date', 'arrival_time', 'departure_time')}
        serializer.save()
        if trip.kind == 'housesit':
            push_sit_change(trip, self.request.user, before)

    @action(detail=True, methods=['get'], url_path='todays-hike')
    def todays_hike(self, request, pk=None):
        """A hike for today from the plan's list (?skip=1,2 for another)."""
        skip = {int(x) for x in request.query_params.get('skip', '').split(',') if x.isdigit()}
        return Response(pick_hike(self.get_object(), skip=skip))

    @action(detail=True, methods=['get'], url_path='hike-stats')
    def hike_stats_view(self, request, pk=None):
        """A plan's Trail log. ?scope=home adds up every visit to the same
        home (repeat sits)."""
        trip = self.get_object()
        visits = same_home(trip, visible_trips(request.user))
        if request.query_params.get('scope') == 'home' and len(visits) > 1:
            stats = hike_stats(TripIdea.objects.filter(trip__in=visits))
            stats['visits'] = [
                {**hike_stats(TripIdea.objects.filter(trip=v)), 'id': v.id, 'title': v.title,
                 'start_date': v.start_date, 'end_date': v.end_date, 'list': None}
                for v in visits
            ]
        else:
            stats = hike_stats(TripIdea.objects.filter(trip=trip), start=trip.start_date, end=trip.end_date)
        stats['home_visits'] = len(visits)
        return Response(stats)

    @action(detail=False, methods=['get'], url_path='sit-planner')
    def sit_planner(self, request):
        """Open dates, and the mix of sits you've applied for that fits best."""
        return Response(plan_sits(visible_trips(request.user), request=request))

    def perform_destroy(self, instance):
        self._require_member(instance)
        instance.delete()

    @action(detail=True, methods=['post'])
    def rsvp(self, request, pk=None):
        """Going, maybe or can't. Anyone who can see the gathering can answer."""
        trip = self.get_object()
        data = RsvpSerializer(data=request.data)
        data.is_valid(raise_exception=True)

        attendee, _ = TripAttendee.objects.get_or_create(
            trip=trip,
            user=request.user,
            defaults={'role': 'member', 'invited_by': trip.created_by},
        )
        attendee.rsvp = data.validated_data['rsvp']
        attendee.save(update_fields=['rsvp'])

        return Response(self.get_serializer(trip).data)

    @action(detail=True, methods=['post'])
    def invite(self, request, pk=None):
        """Invite someone by exact username: a circle member, or a guest."""
        trip = self.get_object()
        self._require_member(trip)
        data = InviteSerializer(data=request.data)
        data.is_valid(raise_exception=True)

        user = User.objects.filter(
            username__iexact=data.validated_data['username'].strip()
        ).first()
        if not user:
            return Response(
                {'detail': 'No one has that username.'},
                status=status.HTTP_404_NOT_FOUND
            )

        role = 'member' if is_circle_member(trip, user) else 'guest'
        TripAttendee.objects.get_or_create(
            trip=trip,
            user=user,
            defaults={'role': role, 'invited_by': request.user},
        )

        return Response(self.get_serializer(trip).data)

    @action(detail=True, methods=['get', 'post', 'delete'], url_path='join-code')
    def join_code(self, request, pk=None):
        """The trip's invite link (made on first ask). DELETE turns it off."""
        from circles.models import CircleJoinCode

        trip = self.get_object()
        self._require_member(trip)
        live = CircleJoinCode.objects.filter(trip=trip, active=True)
        if request.method == 'DELETE':
            live.update(active=False)
            return Response(status=status.HTTP_204_NO_CONTENT)
        jc = live.first() or CircleJoinCode.objects.create(circle=trip.circle, trip=trip, created_by=request.user)
        return Response({'code': jc.code, 'url': request.build_absolute_uri(f'/j/{jc.code}/'), 'uses': jc.uses})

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
            trip__in=visible_trips(self.request.user)
        )

        trip_id = self.request.query_params.get('trip')
        if trip_id:
            queryset = queryset.filter(trip_id=trip_id)

        return queryset

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class TripIdeaViewSet(TripChildViewSet):
    model = TripIdea
    serializer_class = TripIdeaSerializer
    shared_actions = ('heart', 'schedule', 'done', 'hiked')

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
    def hiked(self, request, pk=None):
        """Mark a hike done, with the pets who came and the memory it became."""
        from memories.access import visible_memories

        idea = self.get_object()
        data = HikedSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        if not idea.done_at:
            idea.done_at = timezone.now()
            idea.done_by = request.user
        if 'memory' in data.validated_data:
            memory_id = data.validated_data['memory']
            idea.memory = (
                visible_memories(request.user).filter(id=memory_id).first() if memory_id else None
            )
        idea.save()
        if 'pets' in data.validated_data:
            idea.pets_along.set(TripPet.objects.filter(trip=idea.trip, id__in=data.validated_data['pets']))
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
            idea__trip__in=visible_trips(self.request.user)
        ).select_related('user')

        idea_id = self.request.query_params.get('idea')
        if idea_id:
            queryset = queryset.filter(idea_id=idea_id)

        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class TripBringSlotViewSet(TripChildViewSet):
    """Potluck categories. The host sets them up; everyone reads them."""

    model = TripBringSlot
    serializer_class = BringSlotSerializer

    def get_permissions(self):
        return [permissions.IsAuthenticated()]

    def _require_host(self, trip):
        if trip.created_by_id != self.request.user.id:
            raise PermissionDenied('Only the host can change the categories.')

    def perform_create(self, serializer):
        self._require_host(serializer.validated_data['trip'])
        serializer.save()

    def perform_update(self, serializer):
        self._require_host(serializer.instance.trip)
        serializer.save()

    def perform_destroy(self, instance):
        self._require_host(instance.trip)
        instance.delete()


class TripBringItemViewSet(viewsets.ModelViewSet):
    """What people are bringing. You add and remove your own."""

    serializer_class = BringItemSerializer
    permission_classes = [permissions.IsAuthenticated, IsAuthorOrReadOnly]
    http_method_names = ['get', 'post', 'patch', 'delete']

    def get_queryset(self):
        return TripBringItem.objects.filter(
            slot__trip__in=visible_trips(self.request.user)
        ).select_related('user')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class TripPollViewSet(TripChildViewSet):
    model = TripPoll
    serializer_class = PollSerializer
    shared_actions = ('vote',)
    http_method_names = ['get', 'post', 'delete']

    @action(detail=True, methods=['post'])
    def vote(self, request, pk=None):
        """Vote for an option, or change your vote. Same option again removes it."""
        poll = self.get_object()
        if poll.closed_at:
            return Response({'detail': 'This poll is closed.'}, status=status.HTTP_400_BAD_REQUEST)

        data = VoteSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        option = poll.options.filter(id=data.validated_data['option']).first()
        if not option:
            return Response({'detail': 'Not an option in this poll.'}, status=status.HTTP_400_BAD_REQUEST)

        existing = TripPollVote.objects.filter(poll=poll, user=request.user).first()
        if existing and existing.option_id == option.id:
            existing.delete()
        elif existing:
            existing.option = option
            existing.save(update_fields=['option'])
        else:
            TripPollVote.objects.create(poll=poll, option=option, user=request.user)

        return Response(self.get_serializer(poll).data)

    @action(detail=True, methods=['post'])
    def close(self, request, pk=None):
        """Close (or reopen) a poll. Only whoever asked can."""
        poll = self.get_object()
        poll.closed_at = None if poll.closed_at else timezone.now()
        poll.save(update_fields=['closed_at'])
        return Response(self.get_serializer(poll).data)


class TripPlanChildViewSet(TripChildViewSet):
    """Pets, photos and notes: anyone on the plan can change them."""

    shared_actions = ('list', 'retrieve', 'create', 'update', 'partial_update', 'destroy')
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def perform_create(self, serializer):
        serializer.save(**self.creator_fields())

    def creator_fields(self):
        return {}


class TripPetViewSet(TripPlanChildViewSet):
    model = TripPet
    serializer_class = TripPetSerializer


class TripPhotoViewSet(TripPlanChildViewSet):
    model = TripPhoto
    serializer_class = TripPhotoSerializer
    http_method_names = ['get', 'post', 'delete', 'head', 'options']

    def creator_fields(self):
        return {'uploaded_by': self.request.user}


class TripNoteViewSet(TripPlanChildViewSet):
    model = TripNote
    serializer_class = TripNoteSerializer

    def creator_fields(self):
        return {'user': self.request.user}

    def perform_update(self, serializer):
        serializer.save(edited_by=self.request.user)
