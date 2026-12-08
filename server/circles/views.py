from django.contrib.auth.models import User
from django.utils import timezone

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from activities.models import Activity
from notifications.models import Notification
from .models import Circle, CircleMember, CircleInvite, CircleJoinCode
from .serializers import (
    CircleSerializer,
    CircleMemberSerializer,
    CircleInviteSerializer,
)
from notifications.services import create_circle_notification, create_notification
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser


class CircleViewSet(viewsets.ModelViewSet):
    serializer_class = CircleSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    
    def get_queryset(self):
        queryset = Circle.objects.filter(
            members__user=self.request.user
        ).distinct()

        include_archived = self.request.query_params.get(
            'include_archived'
        )

        if self.action == 'list' and include_archived != 'true':
            queryset = queryset.filter(is_archived=False)

        return queryset.order_by('id')

    def _join_payload(self, jc):
        return {
            'code': jc.code,
            'url': self.request.build_absolute_uri(f'/j/{jc.code}/'),
            'uses': jc.uses,
        }

    @action(detail=True, methods=['get', 'post', 'delete'], url_path='join-code')
    def join_code(self, request, pk=None):
        """GET/POST: the circle's invite link (made on first ask).
        DELETE: turn the old link off; the next ask makes a new one."""
        circle = self.get_object()
        live = circle.join_codes.filter(active=True, trip__isnull=True)
        if request.method == 'DELETE':
            live.update(active=False)
            return Response(status=status.HTTP_204_NO_CONTENT)
        jc = live.first() or CircleJoinCode.objects.create(circle=circle, created_by=request.user)
        return Response(self._join_payload(jc))

    @action(detail=False, methods=['get', 'post'], url_path=r'join/(?P<code>[A-Za-z0-9]+)')
    def join(self, request, code=None):
        """GET: what you'd be joining. POST: join it."""
        jc = CircleJoinCode.objects.filter(code=code.upper(), active=True).select_related('circle').first()
        if not jc or jc.circle.is_archived:
            return Response({'detail': 'This invite link has expired.'}, status=status.HTTP_404_NOT_FOUND)
        circle = jc.circle
        member = circle.members.filter(user=request.user).exists()
        if jc.trip_id:
            from trips.models import TripAttendee
            trip = jc.trip
            on_trip = member and trip.kind == 'trip' or trip.attendees.filter(user=request.user).exists()
            if request.method == 'GET':
                return Response({'circle': circle.id, 'trip': trip.id, 'name': trip.title,
                                 'start_date': str(trip.start_date), 'end_date': str(trip.end_date or ''),
                                 'member_count': trip.attendees.count() or circle.members.count(),
                                 'invited_by': jc.created_by.username, 'already_member': on_trip})
            if not on_trip:
                TripAttendee.objects.get_or_create(
                    trip=trip, user=request.user,
                    defaults={'role': 'member' if member else 'guest', 'invited_by': jc.created_by},
                )
                jc.uses += 1
                jc.save(update_fields=['uses'])
            return Response({'circle': circle.id, 'trip': trip.id, 'joined': not on_trip})
        if request.method == 'GET':
            return Response({'circle': circle.id, 'name': circle.name, 'member_count': circle.members.count(),
                             'invited_by': jc.created_by.username, 'already_member': member})
        if not member:
            CircleMember.objects.create(circle=circle, user=request.user, role='member')
            create_circle_notification(circle=circle, actor=request.user,
                                       notification_type=Notification.MEMBER_JOINED)
            jc.uses += 1
            jc.save(update_fields=['uses'])
        return Response({'circle': circle.id, 'joined': not member})

    @action(detail=False, methods=['post'], url_path='just-me')
    def just_me(self, request):
        """Your own circle for things you plan or remember alone. Made the
        first time you ask for it, then reused."""
        circle = Circle.objects.filter(
            created_by=request.user, circle_type='solo', is_archived=False,
            members__user=request.user,
        ).order_by('id').first()
        if not circle:
            circle = Circle.objects.create(
                name='Just me', circle_type='solo',
                start_date=timezone.localdate(), created_by=request.user,
            )
            CircleMember.objects.create(circle=circle, user=request.user, role='owner')
        return Response(self.get_serializer(circle).data)

    def perform_create(self, serializer):
        circle = serializer.save(created_by=self.request.user)

        CircleMember.objects.create(
            circle=circle,
            user=self.request.user,
            role='owner'
        )


class CircleMemberViewSet(viewsets.ModelViewSet):
    serializer_class = CircleMemberSerializer

    def get_queryset(self):
        return CircleMember.objects.filter(
            circle__members__user=self.request.user
        ).distinct().order_by('id')


class CircleInviteViewSet(viewsets.ModelViewSet):
    serializer_class = CircleInviteSerializer

    def get_queryset(self):
        return CircleInvite.objects.filter(
            invited_user=self.request.user
        )

    def create(self, request, *args, **kwargs):
        circle_id = request.data.get('circle')
        invited_user_id = request.data.get('invited_user')

        try:
            circle = Circle.objects.get(id=circle_id)
        except Circle.DoesNotExist:
            return Response(
                {'error': 'Circle not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        if not CircleMember.objects.filter(
            circle=circle,
            user=request.user
        ).exists():
            return Response(
                {'error': 'You are not a member of this circle'},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            invited_user = User.objects.get(id=invited_user_id)
        except User.DoesNotExist:
            return Response(
                {'error': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        if CircleMember.objects.filter(
            circle=circle,
            user=invited_user
        ).exists():
            return Response(
                {'error': 'User is already a member'},
                status=status.HTTP_400_BAD_REQUEST
            )

        existing_invite = CircleInvite.objects.filter(
            circle=circle,
            invited_user=invited_user
        ).first()

        if existing_invite:
            if existing_invite.status == 'pending':
                return Response(
                    {'error': 'Invite already exists'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            existing_invite.status = 'pending'
            existing_invite.invited_by = request.user
            existing_invite.save()

            serializer = self.get_serializer(existing_invite)

            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )

        invite = CircleInvite.objects.create(
            circle=circle,
            invited_user=invited_user,
            invited_by=request.user,
            status='pending'
        )
        
        create_notification(
            recipient=invited_user,
            actor=request.user,
            notification_type=Notification.CIRCLE_INVITE,
            circle=circle,
        )

        serializer = self.get_serializer(invite)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )
    

    @action(detail=True, methods=['post'])
    def accept(self, request, pk=None):
        invite = self.get_object()

        if invite.invited_user != request.user:
            return Response(
                {'error': 'Not your invite'},
                status=status.HTTP_403_FORBIDDEN
            )

        if invite.status != 'pending':
            return Response(
                {'error': 'Invite already handled'},
                status=status.HTTP_400_BAD_REQUEST
            )

        CircleMember.objects.get_or_create(
            circle=invite.circle,
            user=request.user,
            defaults={
                'role': 'member'
            }
        )

        invite.status = 'accepted'
        invite.responded_at = timezone.now()
        invite.save()

        Activity.objects.create(
            actor=request.user,
            circle=invite.circle,
            activity_type=Activity.MEMBER_JOINED,
        )

        return Response({
            'message': 'Invite accepted'
        })

    @action(detail=True, methods=['post'])
    def decline(self, request, pk=None):
        invite = self.get_object()

        if invite.invited_user != request.user:
            return Response(
                {'error': 'Not your invite'},
                status=status.HTTP_403_FORBIDDEN
            )

        if invite.status != 'pending':
            return Response(
                {'error': 'Invite already handled'},
                status=status.HTTP_400_BAD_REQUEST
            )

        invite.status = 'declined'
        invite.responded_at = timezone.now()
        invite.save()

        return Response({
            'message': 'Invite declined'
        })