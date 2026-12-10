from django.conf import settings
from django.db import models


class Notification(models.Model):
    MEMORY_COMMENT = 'memory_comment'
    MEMORY_REACTION = 'memory_reaction'
    CIRCLE_INVITE = 'circle_invite'
    MEMBER_JOINED = 'member_joined'
    NEW_MEMORY = 'new_memory'

    NOTIFICATION_TYPES = [
        (MEMORY_COMMENT, 'Memory Comment'),
        (MEMORY_REACTION, 'Memory Reaction'),
        (CIRCLE_INVITE, 'Circle Invite'),
        (MEMBER_JOINED, 'Member Joined'),
        (NEW_MEMORY, 'New Memory'),
    ]

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications'
    )

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications_created'
    )

    notification_type = models.CharField(
        max_length=50,
        choices=NOTIFICATION_TYPES
    )

    is_read = models.BooleanField(default=False)

    circle = models.ForeignKey(
        'circles.Circle',
        on_delete=models.CASCADE,
        null=True,
        blank=True
    )

    memory = models.ForeignKey(
        'memories.Memory',
        on_delete=models.CASCADE,
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']


class PushToken(models.Model):
    """An Expo push token for one phone. A phone that logs in as someone
    else moves its token to the new account."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='push_tokens')
    token = models.CharField(max_length=200, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_seen = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'{self.user_id}: {self.token[:24]}'


class PushSent(models.Model):
    """Remembers daily pushes so the same one never goes out twice."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='+')
    key = models.CharField(max_length=120)
    sent_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [('user', 'key')]
