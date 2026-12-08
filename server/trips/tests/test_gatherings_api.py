import pytest

from django.contrib.auth.models import User
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from memories.models import Memory
from trips.models import Trip


def rows(response):
    data = response.data
    return data['results'] if isinstance(data, dict) and 'results' in data else data


def client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def people():
    return {
        name: User.objects.create_user(username=name, password='password123')
        for name in ['jess', 'phil', 'sam', 'nina', 'stranger']
    }


@pytest.fixture
def circle(people):
    circle = Circle.objects.create(
        name='College crew', circle_type='friends',
        start_date='2015-01-01', created_by=people['jess'],
    )
    for name in ['jess', 'phil', 'sam']:
        CircleMember.objects.create(
            circle=circle, user=people[name],
            role='owner' if name == 'jess' else 'member',
        )
    return circle


@pytest.fixture
def gathering(people, circle):
    response = client_for(people['jess']).post('/api/trips/', {
        'circle': circle.id,
        'kind': 'gathering',
        'title': 'Friendsgiving',
        'start_date': '2026-11-21',
        'start_time': '16:00',
        'destination_name': 'Jess’s place',
        'address': '1820 Oak St',
        'invite_ids': [people['phil'].id, people['sam'].id],
    }, format='json')
    assert response.status_code == 201, response.data
    return Trip.objects.get(id=response.data['id'])


@pytest.mark.django_db
def test_creating_a_gathering_invites_people_and_sets_up_slots(gathering, people):
    data = client_for(people['jess']).get(f'/api/trips/{gathering.id}/').data
    assert data['kind'] == 'gathering'
    assert data['is_host'] is True
    assert data['my_rsvp'] == 'going'
    assert {a['username'] for a in data['attendees']} == {'jess', 'phil', 'sam'}
    names = [s['name'] for s in rows(client_for(people['phil']).get(
        f'/api/trip-bring-slots/?trip={gathering.id}'))]
    assert names == ['Mains', 'Sides', 'Dessert', 'Drinks']


@pytest.mark.django_db
def test_invite_ids_must_be_circle_members(circle, people):
    response = client_for(people['jess']).post('/api/trips/', {
        'circle': circle.id, 'kind': 'gathering', 'title': 'X',
        'start_date': '2026-11-21', 'invite_ids': [people['stranger'].id],
    }, format='json')
    assert response.status_code == 400


@pytest.mark.django_db
def test_rsvp(gathering, people):
    phil = client_for(people['phil'])
    response = phil.post(f'/api/trips/{gathering.id}/rsvp/', {'rsvp': 'maybe'})
    assert response.data['my_rsvp'] == 'maybe'
    response = phil.post(f'/api/trips/{gathering.id}/rsvp/', {'rsvp': 'going'})
    assert response.data['my_rsvp'] == 'going'
    assert phil.post(f'/api/trips/{gathering.id}/rsvp/', {'rsvp': 'nah'}).status_code == 400


@pytest.mark.django_db
def test_guest_sees_only_the_gathering(gathering, circle, people):
    Memory.objects.create(
        circle=circle, title='Private circle memory',
        memory_date='2024-01-01', created_by=people['jess'],
    ) if hasattr(Memory, 'created_by') else None

    jess = client_for(people['jess'])
    response = jess.post(f'/api/trips/{gathering.id}/invite/', {'username': 'NINA'})
    assert response.status_code == 200
    guest = next(a for a in response.data['attendees'] if a['username'] == 'nina')
    assert guest['role'] == 'guest'

    nina = client_for(people['nina'])
    trips = rows(nina.get('/api/trips/'))
    assert [t['title'] for t in trips] == ['Friendsgiving']
    assert nina.get(f'/api/trips/{gathering.id}/').data['is_guest'] is True

    # She can RSVP and say what she's bringing...
    assert nina.post(f'/api/trips/{gathering.id}/rsvp/', {'rsvp': 'going'}).status_code == 200
    sides = rows(client_for(people['nina']).get(f'/api/trip-bring-slots/?trip={gathering.id}'))[1]
    assert nina.post('/api/trip-bring-items/', {'slot': sides['id'], 'text': 'Mac and cheese'}).status_code == 201

    # ...but can't change the plan or see the circle's memories.
    assert nina.patch(f'/api/trips/{gathering.id}/', {'title': 'Mine'}).status_code == 403
    assert nina.post(f'/api/trips/{gathering.id}/invite/', {'username': 'stranger'}).status_code == 403
    memories = nina.get(f'/api/memories/?circle={circle.id}')
    results = memories.data.get('results', memories.data) if memories.status_code == 200 else []
    assert results == []


@pytest.mark.django_db
def test_invite_unknown_username(gathering, people):
    response = client_for(people['jess']).post(
        f'/api/trips/{gathering.id}/invite/', {'username': 'nobody'})
    assert response.status_code == 404


@pytest.mark.django_db
def test_stranger_sees_nothing(gathering, people):
    stranger = client_for(people['stranger'])
    assert stranger.get(f'/api/trips/{gathering.id}/').status_code == 404
    assert stranger.post(f'/api/trips/{gathering.id}/rsvp/', {'rsvp': 'going'}).status_code == 404


@pytest.mark.django_db
def test_bringing(gathering, people):
    slots = rows(client_for(people['phil']).get(f'/api/trip-bring-slots/?trip={gathering.id}'))
    sides = slots[1]

    phil = client_for(people['phil'])
    item = phil.post('/api/trip-bring-items/', {'slot': sides['id'], 'text': 'Mashed potatoes'})
    assert item.status_code == 201
    assert item.data['is_mine'] is True

    # Only the host changes categories.
    assert phil.patch(f'/api/trip-bring-slots/{sides["id"]}/', {'needed': 6}).status_code == 403
    jess = client_for(people['jess'])
    assert jess.patch(f'/api/trip-bring-slots/{sides["id"]}/', {'needed': 6}).status_code == 200
    assert jess.post('/api/trip-bring-slots/', {
        'trip': gathering.id, 'name': 'Ice', 'needed': 1, 'order': 9,
    }).status_code == 201

    # People remove only their own.
    assert jess.delete(f'/api/trip-bring-items/{item.data["id"]}/').status_code == 403
    assert phil.delete(f'/api/trip-bring-items/{item.data["id"]}/').status_code == 204


@pytest.mark.django_db
def test_polls(gathering, people):
    sam = client_for(people['sam'])
    poll = sam.post('/api/trip-polls/', {
        'trip': gathering.id,
        'question': 'Turkey or ham?',
        'option_texts': ['Turkey', 'Ham', 'Both!'],
    }, format='json')
    assert poll.status_code == 201, poll.data
    turkey, ham = poll.data['options'][0]['id'], poll.data['options'][1]['id']

    phil = client_for(people['phil'])
    voted = phil.post(f'/api/trip-polls/{poll.data["id"]}/vote/', {'option': turkey})
    assert voted.data['my_vote'] == turkey
    voted = phil.post(f'/api/trip-polls/{poll.data["id"]}/vote/', {'option': ham})
    assert voted.data['my_vote'] == ham
    assert voted.data['total_votes'] == 1

    # Only whoever asked closes it; closed polls take no votes.
    assert phil.post(f'/api/trip-polls/{poll.data["id"]}/close/').status_code == 403
    assert sam.post(f'/api/trip-polls/{poll.data["id"]}/close/').data['closed_at']
    assert phil.post(f'/api/trip-polls/{poll.data["id"]}/vote/', {'option': turkey}).status_code == 400

    too_few = sam.post('/api/trip-polls/', {
        'trip': gathering.id, 'question': '?', 'option_texts': ['Only one'],
    }, format='json')
    assert too_few.status_code == 400


@pytest.mark.django_db
def test_trip_can_invite_people_from_your_other_circles_as_guests(circle, people):
    # nina shares a different circle with jess, but not "College crew".
    other = Circle.objects.create(name='Family', circle_type='family', start_date='2000-01-01', created_by=people['jess'])
    CircleMember.objects.create(circle=other, user=people['jess'], role='owner')
    CircleMember.objects.create(circle=other, user=people['nina'], role='member')

    response = client_for(people['jess']).post('/api/trips/', {
        'circle': circle.id, 'title': 'Lisbon', 'start_date': '2027-03-01',
        'invite_ids': [people['phil'].id, people['nina'].id],
    }, format='json')
    assert response.status_code == 201, response.data
    trip = Trip.objects.get(id=response.data['id'])
    roles = {a.user.username: (a.role, a.rsvp) for a in trip.attendees.select_related('user')}
    assert roles['phil'] == ('member', 'going')
    assert roles['nina'] == ('guest', 'going')
    assert roles['jess'][1] == 'going'
    # The guest sees the trip but not the circle.
    assert client_for(people['nina']).get(f'/api/trips/{trip.id}/').status_code == 200
    assert client_for(people['nina']).get(f'/api/circles/{circle.id}/').status_code in (403, 404)


@pytest.mark.django_db
def test_trip_guests_see_and_add_trip_memories_only(circle, people):
    other = Circle.objects.create(name='Family', circle_type='family', start_date='2000-01-01', created_by=people['jess'])
    CircleMember.objects.create(circle=other, user=people['jess'], role='owner')
    CircleMember.objects.create(circle=other, user=people['nina'], role='member')
    jess, nina = client_for(people['jess']), client_for(people['nina'])
    trip_id = jess.post('/api/trips/', {
        'circle': circle.id, 'title': 'Lisbon', 'start_date': '2027-03-01', 'invite_ids': [people['nina'].id],
    }, format='json').data['id']
    private = Memory.objects.create(circle=circle, title='Circle only', memory_date='2026-01-01', created_by=people['jess'])

    # nina (a guest) adds a memory to the trip, and jess sees it.
    r = nina.post('/api/memories/', {'circle': circle.id, 'trip': trip_id, 'title': 'Pastéis', 'memory_date': '2027-03-02'}, format='json')
    assert r.status_code == 201, r.data
    assert any(m['title'] == 'Pastéis' for m in rows(jess.get('/api/memories/')))
    # nina sees the trip memory but not the circle's other memories.
    titles = [m['title'] for m in rows(nina.get('/api/memories/'))]
    assert 'Pastéis' in titles and 'Circle only' not in titles
    assert nina.get(f'/api/memories/{private.id}/').status_code == 404
    # Without the trip she can't post into the circle.
    r = nina.post('/api/memories/', {'circle': circle.id, 'title': 'Sneaky', 'memory_date': '2027-03-02'}, format='json')
    assert r.status_code == 400
    # And strangers can't post into circles they aren't in.
    r = client_for(people['stranger']).post('/api/memories/', {'circle': circle.id, 'title': 'X', 'memory_date': '2027-03-02'}, format='json')
    assert r.status_code == 400
