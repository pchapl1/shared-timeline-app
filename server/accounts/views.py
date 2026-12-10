from rest_framework import generics, permissions
from rest_framework.permissions import AllowAny
from django.contrib.auth.models import User
from .serializers import RegisterSerializer, UserSearchSerializer
from django.contrib.auth import get_user_model
from django.conf import settings
from rest_framework import status
from rest_framework.response import Response


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]  # Allow anyone to access this view

    def create(self, request, *args, **kwargs):
        # A private install closes sign-up once everyone has an account.
        if not settings.REGISTRATION_OPEN:
            return Response(
                {'detail': 'Sign-up is closed.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().create(request, *args, **kwargs)

User = get_user_model()

class UserSearchView(generics.ListAPIView):
    """Instagram-style people search (Phillip, Dec 9): results as you type,
    matching the start of a username or any part of a name, with photos.
    Never matches emails. People you already share a circle with come first.
    With ?circle=<id>, each result says whether they’re already in it or invited
    (only when you are a member of that circle yourself).
    """

    serializer_class = UserSearchSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        from django.db.models import Case, IntegerField, Q, Value, When

        from circles.models import CircleMember

        query = self.request.query_params.get('q', '').strip().lstrip('@')
        if len(query) < 2:
            return User.objects.none()

        me = self.request.user
        my_circles = CircleMember.objects.filter(user=me).values('circle_id')
        known = CircleMember.objects.filter(circle_id__in=my_circles).values('user_id')

        return (
            User.objects.filter(is_active=True)
            .filter(
                Q(username__istartswith=query)
                | Q(profile__display_name__icontains=query)
                | Q(first_name__istartswith=query)
                | Q(last_name__istartswith=query)
            )
            .exclude(id=me.id)
            .select_related('profile')
            .annotate(
                rank=Case(
                    When(username__iexact=query, then=Value(0)),
                    When(id__in=known, then=Value(1)),
                    When(username__istartswith=query, then=Value(2)),
                    default=Value(3),
                    output_field=IntegerField(),
                )
            )
            .order_by('rank', 'username')[:20]
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        circle_id = self.request.query_params.get('circle')
        context['in_circle'] = set()
        context['invited'] = set()
        if circle_id and circle_id.isdigit():
            from circles.models import CircleInvite, CircleMember

            if CircleMember.objects.filter(circle_id=circle_id, user=self.request.user).exists():
                context['in_circle'] = set(
                    CircleMember.objects.filter(circle_id=circle_id).values_list('user_id', flat=True)
                )
                context['invited'] = set(
                    CircleInvite.objects.filter(circle_id=circle_id, status='pending')
                    .values_list('invited_user_id', flat=True)
                )
        return context
