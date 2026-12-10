import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from memories.models import Memory
from trips.models import Trip, TripIdea, TripIdeaHeart


def client_for(user):
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.fixture
def phil(db):
    return User.objects.create_user(username='phil', password='password123')


@pytest.fixture
def partner(db):
    return User.objects.create_user(username='partner', password='password123')


@pytest.fixture
def outsider(db):
    return User.objects.create_user(username='outsider', password='password123')


@pytest.fixture
def circle(phil, partner):
    c = Circle.objects.create(name='Us', circle_type='couple', start_date='2024-01-01', created_by=phil)
    CircleMember.objects.create(circle=c, user=phil, role='owner')
    CircleMember.objects.create(circle=c, user=partner, role='member')
    return c


def add(c, circle, title, **kw):
    r = c.post('/api/someday/', {'circle': circle.id, 'title': title, **kw}, format='json')
    assert r.status_code == 201, r.data
    return r.data


def titles(c, circle):
    return [i['title'] for i in c.get(f'/api/someday/?circle={circle.id}').data]


def test_add_place_or_plain_text_and_privacy(phil, partner, outsider, circle):
    c = client_for(phil)
    place = add(c, circle, 'Northern lights', category='place', place_name='Tromsø',
                latitude='69.649200', longitude='18.955300', note='Go in February?')
    assert place['note'] == 'Go in February?' and place['can_edit']
    add(c, circle, 'Learn to surf', category='activity')
    assert len(client_for(partner).get('/api/someday/').data) == 2
    assert client_for(outsider).get('/api/someday/').data == []
    r = client_for(outsider).post('/api/someday/', {'circle': circle.id, 'title': 'x'})
    assert r.status_code == 400
    # Only the creator edits; anyone in the circle hearts.
    assert client_for(partner).patch(f"/api/someday/{place['id']}/", {'title': 'y'}).status_code == 403


def test_hearts_order_then_drag_sticks(phil, partner, circle):
    c, p = client_for(phil), client_for(partner)
    a = add(c, circle, 'A')
    b = add(c, circle, 'B')
    d = add(c, circle, 'D')
    p.post(f"/api/someday/{a['id']}/heart/")
    c.post(f"/api/someday/{a['id']}/heart/")
    r = p.post(f"/api/someday/{b['id']}/heart/")
    assert r.data['heart_count'] == 1 and r.data['hearted_by_me']
    assert titles(c, circle) == ['A', 'B', 'D']
    # Someone drags D to the top: the order sticks for everyone.
    assert p.post('/api/someday/reorder/', {'circle': circle.id, 'ids': [d['id'], a['id']]}, format='json').status_code == 200
    assert titles(c, circle) == ['D', 'A', 'B']
    # Hearts no longer move things, new items join at the end.
    c.post(f"/api/someday/{b['id']}/heart/")
    add(c, circle, 'E')
    assert titles(c, circle) == ['D', 'A', 'B', 'E']
    # Sort by hearts resets it.
    c.post('/api/someday/sort-by-hearts/', {'circle': circle.id}, format='json')
    # A and B tie on 2 hearts, so the newer one (B) goes first.
    assert titles(c, circle) == ['B', 'A', 'E', 'D']


def test_reorder_rejects_other_circles(phil, outsider, circle):
    item = add(client_for(phil), circle, 'A')
    other = Circle.objects.create(name='Other', circle_type='friends', start_date='2024-01-01', created_by=outsider)
    CircleMember.objects.create(circle=other, user=outsider, role='owner')
    assert client_for(outsider).post('/api/someday/reorder/', {'circle': circle.id, 'ids': [item['id']]}, format='json').status_code == 403
    assert client_for(outsider).post('/api/someday/reorder/', {'circle': other.id, 'ids': [item['id']]}, format='json').status_code == 400


def test_done_and_memory_link(phil, partner, circle):
    item = add(client_for(phil), circle, 'Northern lights')
    p = client_for(partner)
    r = p.post(f"/api/someday/{item['id']}/done/", {}, format='json')
    assert r.data['done_at'] and r.data['done_by_username'] == 'partner'
    mem = Memory.objects.create(circle=circle, title='Aurora night', memory_date='2027-02-10', created_by=partner)
    r = p.post(f"/api/someday/{item['id']}/done/", {'memory': mem.id}, format='json')
    assert r.data['memory'] == mem.id and r.data['memory_title'] == 'Aurora night' and r.data['done_at']
    r = p.post(f"/api/someday/{item['id']}/done/", {'done': False}, format='json')
    assert r.data['done_at'] is None and r.data['memory'] is None


def test_comments(phil, partner, outsider, circle):
    item = add(client_for(phil), circle, 'Noma')
    p = client_for(partner)
    assert p.post('/api/someday-comments/', {'item': item['id'], 'text': 'Book 3 months ahead'}).status_code == 201
    assert client_for(outsider).post('/api/someday-comments/', {'item': item['id'], 'text': 'hi'}).status_code in (400, 403)
    r = client_for(phil).get(f"/api/someday-comments/?item={item['id']}")
    assert [x['text'] for x in r.data] == ['Book 3 months ahead']
    assert client_for(phil).get('/api/someday/').data[0]['comment_count'] == 1


def test_trip_idea_moves_to_someday(phil, partner, circle):
    trip = Trip.objects.create(circle=circle, title='Japan', start_date='2026-03-03', end_date='2026-03-10', created_by=phil)
    idea = TripIdea.objects.create(trip=trip, title='Robot café', category='food', created_by=phil)
    TripIdeaHeart.objects.create(idea=idea, user=partner)
    c = client_for(phil)
    r = c.post('/api/someday/from-idea/', {'idea': idea.id}, format='json')
    assert r.status_code == 201 and r.data['heart_count'] == 1 and r.data['from_trip'] == trip.id
    assert c.post('/api/someday/from-idea/', {'idea': idea.id}, format='json').status_code == 200
    assert titles(c, circle) == ['Robot café']
