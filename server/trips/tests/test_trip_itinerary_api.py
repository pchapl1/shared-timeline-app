import pytest

from django.contrib.auth.models import User
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from trips.models import Trip, TripBooking, TripIdea


def client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def people():
    return {
        name: User.objects.create_user(username=name, password='password123')
        for name in ['phil', 'partner', 'outsider']
    }


@pytest.fixture
def trip(people):
    circle = Circle.objects.create(
        name='Us two',
        circle_type='couple',
        start_date='2024-01-01',
        created_by=people['phil'],
    )
    CircleMember.objects.create(circle=circle, user=people['phil'], role='owner')
    CircleMember.objects.create(circle=circle, user=people['partner'], role='member')
    return Trip.objects.create(
        circle=circle,
        title='Chicago',
        start_date='2027-05-01',
        end_date='2027-05-04',
        created_by=people['phil'],
    )


@pytest.fixture
def idea(trip, people):
    return TripIdea.objects.create(
        trip=trip,
        title='Half Acre Brewing',
        category='drink',
        created_by=people['phil'],
    )


@pytest.mark.django_db
def test_place_details_and_tags_saved(trip, people):
    response = client_for(people['phil']).post('/api/trip-ideas/', {
        'trip': trip.id,
        'title': 'Intelligentsia',
        'category': 'drink',
        'address': '53 E Randolph St, Chicago',
        'latitude': '41.884500',
        'longitude': '-87.625800',
        'website': 'https://intelligentsia.com',
        'phone': '+1 312 555 0100',
        'any_location': True,
        'price_level': 2,
        'needs_booking': False,
        'open_late': True,
    }, format='json')
    assert response.status_code == 201, response.data
    assert response.data['any_location'] is True
    assert response.data['price_level'] == 2
    assert response.data['hearted_by'] == []

    bad = client_for(people['phil']).post('/api/trip-ideas/', {
        'trip': trip.id, 'title': 'X', 'price_level': 9,
    }, format='json')
    assert bad.status_code == 400


@pytest.mark.django_db
def test_hearted_by_lists_faces(idea, people):
    client_for(people['partner']).post(f'/api/trip-ideas/{idea.id}/heart/')
    response = client_for(people['phil']).get(f'/api/trip-ideas/{idea.id}/')
    assert [h['username'] for h in response.data['hearted_by']] == ['partner']
    assert response.data['can_edit'] is True
    other = client_for(people['partner']).get(f'/api/trip-ideas/{idea.id}/')
    assert other.data['can_edit'] is False


@pytest.mark.django_db
def test_anyone_on_trip_can_schedule_and_unschedule(idea, people):
    partner = client_for(people['partner'])
    response = partner.post(
        f'/api/trip-ideas/{idea.id}/schedule/',
        {'date': '2027-05-02', 'time': '16:00'},
        format='json'
    )
    assert response.status_code == 200, response.data
    assert response.data['scheduled_date'] == '2027-05-02'
    assert response.data['scheduled_time'] == '16:00:00'

    response = partner.post(
        f'/api/trip-ideas/{idea.id}/schedule/', {'date': None}, format='json'
    )
    assert response.data['scheduled_date'] is None
    assert response.data['scheduled_time'] is None

    # Editing the idea itself stays with whoever added it.
    edit = partner.patch(f'/api/trip-ideas/{idea.id}/', {'title': 'Nope'})
    assert edit.status_code == 403


@pytest.mark.django_db
def test_check_off_toggles(idea, people):
    partner = client_for(people['partner'])
    response = partner.post(f'/api/trip-ideas/{idea.id}/done/')
    assert response.data['done_at'] is not None
    assert response.data['done_by_username'] == 'partner'

    response = partner.post(f'/api/trip-ideas/{idea.id}/done/')
    assert response.data['done_at'] is None


@pytest.mark.django_db
def test_outsider_cannot_schedule_or_comment(idea, people):
    outsider = client_for(people['outsider'])
    response = outsider.post(
        f'/api/trip-ideas/{idea.id}/schedule/', {'date': '2027-05-02'},
        format='json'
    )
    assert response.status_code == 404

    response = outsider.post('/api/trip-idea-comments/', {
        'idea': idea.id, 'text': 'hi',
    })
    assert response.status_code == 400


@pytest.mark.django_db
def test_comments(idea, people):
    partner = client_for(people['partner'])
    response = partner.post('/api/trip-idea-comments/', {
        'idea': idea.id, 'text': 'Get the Daisy Cutter',
    })
    assert response.status_code == 201

    listing = client_for(people['phil']).get(
        f'/api/trip-idea-comments/?idea={idea.id}'
    )
    results = listing.data.get('results', listing.data)
    assert [c['username'] for c in results] == ['partner']

    idea_data = client_for(people['phil']).get(f'/api/trip-ideas/{idea.id}/')
    assert idea_data.data['comment_count'] == 1

    # Only the author can delete their comment.
    comment_id = response.data['id']
    assert client_for(people['phil']).delete(
        f'/api/trip-idea-comments/{comment_id}/'
    ).status_code == 403
    assert partner.delete(
        f'/api/trip-idea-comments/{comment_id}/'
    ).status_code == 204


@pytest.mark.django_db
def test_reorder_day(trip, idea, people):
    booking = TripBooking.objects.create(
        trip=trip, kind='event', title='Cubs game', date='2027-05-02',
        created_by=people['phil'],
    )
    response = client_for(people['partner']).post(
        f'/api/trips/{trip.id}/reorder/',
        {'items': [
            {'type': 'booking', 'id': booking.id},
            {'type': 'idea', 'id': idea.id},
        ]},
        format='json'
    )
    assert response.status_code == 200, response.data
    booking.refresh_from_db()
    idea.refresh_from_db()
    assert (booking.day_order, idea.day_order) == (0, 1)

    other_trip = Trip.objects.create(
        circle=trip.circle, title='Other', start_date='2027-06-01',
        created_by=people['phil'],
    )
    response = client_for(people['phil']).post(
        f'/api/trips/{other_trip.id}/reorder/',
        {'items': [{'type': 'idea', 'id': idea.id}]},
        format='json'
    )
    assert response.status_code == 400
    idea.refresh_from_db()
    assert idea.day_order == 1
