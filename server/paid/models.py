import secrets

from django.contrib.auth.models import User
from django.db import models


def new_token():
    return secrets.token_hex(5)


class ForwardingAddress(models.Model):
    """bookings+<token>@INBOUND_EMAIL_DOMAIN: forward a confirmation email
    there and it becomes a booking on the matching trip."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='forwarding_address')
    token = models.CharField(max_length=20, unique=True, default=new_token)
    created_at = models.DateTimeField(auto_now_add=True)


class InboundEmail(models.Model):
    """What came in and what we made of it, so mistakes can be checked."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='inbound_emails')
    subject = models.CharField(max_length=255, blank=True)
    received_at = models.DateTimeField(auto_now_add=True)
    booking = models.ForeignKey('trips.TripBooking', null=True, blank=True, on_delete=models.SET_NULL)
    status = models.CharField(max_length=20, default='new')  # new, booked, no_trip, not_booking, failed
    detail = models.TextField(blank=True)


class FlightWatch(models.Model):
    """A flight booking we check for delays and gate changes."""

    booking = models.OneToOneField('trips.TripBooking', on_delete=models.CASCADE, related_name='flight_watch')
    flight_number = models.CharField(max_length=10)
    date = models.DateField()
    status = models.CharField(max_length=40, blank=True)
    departure_gate = models.CharField(max_length=10, blank=True)
    delay_minutes = models.IntegerField(default=0)
    checked_at = models.DateTimeField(null=True, blank=True)
