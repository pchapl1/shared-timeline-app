from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification, PushToken
from .serializers import NotificationSerializer


class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(
            recipient=self.request.user
        ).select_related(
            'recipient',
            'actor',
            'circle',
            'memory',
        ).order_by('-created_at')
    
    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        notification = self.get_object()

        notification.is_read = True
        notification.save()

        return Response(
            {'status': 'read'}
        )
    
    @action(detail=False, methods=['get'])
    def unread_count(self, request):
        count = Notification.objects.filter(
            recipient=request.user,
            is_read=False,
        ).count()

        return Response({
            'count': count,
        })

class PushTokenView(APIView):
    """POST /api/push-tokens/ {token} saves this phone; DELETE forgets it
    (on log out)."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        token = str(request.data.get('token') or '').strip()
        if not token.startswith(('ExponentPushToken[', 'ExpoPushToken[')):
            return Response({'detail': 'Not an Expo push token.'}, status=400)
        PushToken.objects.update_or_create(token=token, defaults={'user': request.user})
        return Response({'ok': True})

    def delete(self, request):
        token = str(request.data.get('token') or '').strip()
        PushToken.objects.filter(token=token, user=request.user).delete()
        return Response(status=204)
