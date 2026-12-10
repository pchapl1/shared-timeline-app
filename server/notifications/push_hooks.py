"""Turns in-app notifications into phone pushes."""

from django.db.models.signals import post_save
from django.dispatch import receiver

from memories.models import MemoryComment

from . import push
from .models import Notification


def name_of(user):
    full = f'{user.first_name} {user.last_name}'.strip()
    return full or user.username


def involved(user, memory):
    """Replies go to the poster and anyone who already commented."""
    return memory.created_by_id == user.id or MemoryComment.objects.filter(memory=memory, user=user).exists()


@receiver(post_save, sender=Notification)
def push_notification(sender, instance, created, **kwargs):
    if not created:
        return
    n = instance
    who = name_of(n.actor)
    circle = n.circle.name if n.circle_id else ''
    memory = n.memory
    data = {'circle': n.circle_id, 'memory': n.memory_id}

    if n.notification_type == Notification.NEW_MEMORY and memory:
        push.send(n.recipient, pref='new_memories', circle_id=n.circle_id,
                  title=circle or 'New memory', body=f'{who} added “{memory.title}”', data=data)
    elif n.notification_type == Notification.MEMORY_COMMENT and memory:
        if involved(n.recipient, memory):
            push.send(n.recipient, pref='replies', circle_id=n.circle_id,
                      title=memory.title, body=f'{who} commented', data=data)
    elif n.notification_type == Notification.MEMORY_REACTION and memory:
        if memory.created_by_id == n.recipient_id:
            push.send(n.recipient, pref='replies', circle_id=n.circle_id,
                      title=memory.title, body=f'{who} loved your memory', data=data)
    elif n.notification_type == Notification.CIRCLE_INVITE:
        push.send(n.recipient, pref='invites',
                  title='You’re invited', body=f'{who} invited you to {circle or "a circle"}',
                  data={'screen': 'invites'})
    elif n.notification_type == Notification.MEMBER_JOINED:
        push.send(n.recipient, pref='invites', circle_id=n.circle_id,
                  title=circle or 'Timelines', body=f'{who} joined', data={'circle': n.circle_id})
