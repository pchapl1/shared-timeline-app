import pytest

from django.contrib.auth.models import User
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from trips.models import Trip, TripIdea


@pytest.fixture
def user():
    return User.objects.create_user(username='phil', password='password123')


@pytest.fixture
def partner():
    return User.objects.create_user(username='partner', password='password123')


@pytest.fixture
def outsider():
    return User.objects.create_user(username='outsider', password='password123')


def client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def trip(user, partner):
    circle = Circle.objects.create(
        name='Us two',
        circle_type='couple',
        start_date='2024-01-01',
        created_by=user,
    )
    CircleMember.objects.create(circle=circle, user=user, role='owner')
    CircleMember.objects.create(circle=circle, user=partner, role='member')

    return Trip.objects.create(
        circle=circle,
        title='Japan',
        start_date='2027-03-03',
        end_date='2027-03-14',
        created_by=user,
    )


@pytest.mark.django_db
def test_member_adds_idea_and_both_heart_it(user, partner, trip):
    response = client_for(user).post('/api/trip-ideas/', {
        'trip': trip.id,
        'title': 'Tsukiji Outer Market',
        'category': 'food',
        'place_name': 'Tokyo',
    })
    assert response.status_code == 201
    idea_id = response.data['id']
    assert response.data['heart_count'] == 0

    response = client_for(user).post(f'/api/trip-ideas/{idea_id}/heart/')
    assert response.data['heart_count'] == 1
    assert response.data['hearted_by_me'] is True

    response = client_for(partner).post(f'/api/trip-ideas/{idea_id}/heart/')
    assert response.data['heart_count'] == 2

    # A second tap takes the heart away again.
    response = client_for(partner).post(f'/api/trip-ideas/{idea_id}/heart/')
    assert response.data['heart_count'] == 1
    assert response.data['hearted_by_me'] is False


@pytest.mark.django_db
def test_ideas_filter_by_trip(user, trip):
    TripIdea.objects.create(trip=trip, title='A', created_by=user)
    response = client_for(user).get(f'/api/trip-ideas/?trip={trip.id}')
    results = response.data.get('results', response.data)
    assert [idea['title'] for idea in results] == ['A']


@pytest.mark.django_db
def test_outsider_cannot_see_or_add_ideas(user, outsider, trip):
    TripIdea.objects.create(trip=trip, title='Secret', created_by=user)

    response = client_for(outsider).get('/api/trip-ideas/')
    results = response.data.get('results', response.data)
    assert results == []

    response = client_for(outsider).post('/api/trip-ideas/', {
        'trip': trip.id,
        'title': 'Sneaky',
    })
    assert response.status_code == 400


@pytest.mark.django_db
def test_only_the_person_who_added_an_idea_can_delete_it(user, partner, trip):
    idea = TripIdea.objects.create(trip=trip, title='Mine', created_by=user)

    response = client_for(partner).delete(f'/api/trip-ideas/{idea.id}/')
    assert response.status_code == 403

    response = client_for(user).delete(f'/api/trip-ideas/{idea.id}/')
    assert response.status_code == 204


@pytest.mark.django_db
def test_member_adds_booking(user, partner, trip):
    response = client_for(partner).post('/api/trip-bookings/', {
        'trip': trip.id,
        'kind': 'flight',
        'title': 'SFO to Tokyo',
        'date': '2027-03-03',
        'time': '11:05',
        'confirmation': 'ABC123',
    })
    assert response.status_code == 201

    response = client_for(user).get(f'/api/trip-bookings/?trip={trip.id}')
    results = response.data.get('results', response.data)
    assert results[0]['confirmation'] == 'ABC123'
    assert results[0]['time'] == '11:05:00'
    assert results[0]['created_by_username'] == 'partner'
