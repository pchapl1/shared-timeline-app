from django.db.models import Q

from .models import Trip


def visible_trips(user):
    """Plans someone can see: every plan in their circles, plus gatherings
    they were invited to as a guest."""
    return Trip.objects.filter(
        Q(circle__members__user=user) | Q(attendees__user=user)
    ).distinct()


def is_circle_member(trip, user):
    return trip.circle.members.filter(user=user).exists()


def can_see_trip(trip, user):
    return is_circle_member(trip, user) or trip.attendees.filter(user=user).exists()
