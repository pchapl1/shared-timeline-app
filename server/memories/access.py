"""Who can see a memory.

Circle members see all of the circle's memories. Someone on a trip (a trip
attendee, guests included) also sees, and can add, the memories on that
trip, without seeing the rest of the circle (Phillip, Dec 8).
"""

from django.db.models import Q

from .models import Memory


def visible_memories(user):
    return Memory.objects.filter(
        Q(circle__members__user=user) | Q(trip__attendees__user=user)
    ).distinct()


def can_post_memory(user, circle, trip):
    if circle.members.filter(user=user).exists():
        return True
    return bool(trip and trip.circle_id == circle.id and trip.attendees.filter(user=user).exists())
