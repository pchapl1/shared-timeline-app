"""Claude calls for the parked paid extras. Imported lazily so the server
runs without the anthropic package while these are switched off."""

import json

MODEL = 'claude-opus-5-5'

DAY_PLAN_SCHEMA = {
    'type': 'object',
    'properties': {
        'stops': {
            'type': 'array',
            'items': {
                'type': 'object',
                'properties': {
                    'idea_id': {'type': 'integer'},
                    'time': {'type': 'string', 'description': 'HH:MM, 24 hour, local time'},
                    'why': {'type': 'string', 'description': 'One short sentence for the traveller.'},
                },
                'required': ['idea_id', 'time', 'why'],
                'additionalProperties': False,
            },
        },
        'summary': {'type': 'string'},
    },
    'required': ['stops', 'summary'],
    'additionalProperties': False,
}

BOOKING_SCHEMA = {
    'type': 'object',
    'properties': {
        'is_booking': {'type': 'boolean'},
        'kind': {'type': 'string', 'enum': ['flight', 'lodging', 'car', 'event', 'other']},
        'title': {'type': 'string', 'description': 'Short, e.g. "TAP TP204 Seattle to Lisbon" or "Hotel Avenida"'},
        'date': {'type': 'string', 'description': 'YYYY-MM-DD start date, or empty'},
        'end_date': {'type': 'string', 'description': 'YYYY-MM-DD end date (check-out, return), or empty'},
        'time': {'type': 'string', 'description': 'HH:MM local start time, or empty'},
        'confirmation': {'type': 'string', 'description': 'Confirmation or booking code, or empty'},
        'flight_number': {'type': 'string', 'description': 'Airline code and number like TP204, flights only, or empty'},
        'place': {'type': 'string', 'description': 'City or address, or empty'},
        'note': {'type': 'string', 'description': 'Anything else useful in one or two lines, or empty'},
    },
    'required': ['is_booking', 'kind', 'title', 'date', 'end_date', 'time', 'confirmation',
                 'flight_number', 'place', 'note'],
    'additionalProperties': False,
}


class AIError(Exception):
    pass


def _ask(system, user, schema, max_tokens=4000):
    import anthropic  # only needed once a paid feature is switched on

    client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY
    try:
        response = client.beta.messages.create(
            model=MODEL,
            max_tokens=max_tokens,
            betas=['server-side-fallback-2026-07-01'],
            fallbacks='default',
            output_config={'effort': 'low', 'format': {'type': 'json_schema', 'schema': schema}},
            system=system,
            messages=[{'role': 'user', 'content': user}],
        )
    except anthropic.RateLimitError as e:
        raise AIError('busy') from e
    except anthropic.APIStatusError as e:
        raise AIError(f'api {e.status_code}') from e
    except anthropic.APIConnectionError as e:
        raise AIError('connection') from e
    if response.stop_reason == 'refusal':
        raise AIError('refused')
    if response.stop_reason == 'max_tokens':
        raise AIError('too long')
    text = next((b.text for b in response.content if b.type == 'text'), '')
    try:
        return json.loads(text)
    except json.JSONDecodeError as e:
        raise AIError('bad json') from e


def plan_day(trip, day, ideas, bookings, weather=''):
    """Order hearted ideas into a day around fixed bookings, and the weather."""
    lines = [f'Trip: {trip.title} ({trip.destination_name or ""}). Day: {day:%A %B %d, %Y}.']
    if weather:
        lines.append(f'Weather that day: {weather}.')
    lines += ['', 'Fixed bookings that day:']
    lines += [f'- {b.time or "any time"} {b.title} ({b.kind})' for b in bookings] or ['- none']
    lines += ['', 'Ideas to fit in (id, title, kind, place, hearts, notes):']
    for i in ideas:
        flags = ', '.join(f for f, on in [('needs booking', i.needs_booking), ('open late', i.open_late)] if on)
        lines.append(f'- {i.id} | {i.title} | {i.category} | {i.place_name or i.address or "?"} | '
                     f'{i.heart_count} hearts | {i.note[:200]} {flags}')
    system = (
        'You plan one relaxed day of a trip for friends or a couple. Use only the idea ids given. '
        'Pick what fits in one day, favour ideas with more hearts, keep nearby places together, '
        'put meals at meal times and nightlife late, and never clash with the fixed bookings. '
        'Leave out ideas that do not fit rather than cramming. If the weather is given, put outdoor '
        'ideas in the dry hours and prefer indoor ones when rain is likely.'
    )
    plan = _ask(system, '\n'.join(lines), DAY_PLAN_SCHEMA)
    valid = {i.id for i in ideas}
    plan['stops'] = [s for s in plan.get('stops', []) if s.get('idea_id') in valid]
    return plan


def read_booking_email(subject, body):
    system = (
        'You read travel confirmation emails (flights, hotels, rentals, cars, tickets) and pull out the booking. '
        'If the email is not a confirmed booking (marketing, a receipt for something else), set is_booking false. '
        'Use empty strings for anything not in the email; never guess dates.'
    )
    return _ask(system, f'Subject: {subject}\n\n{body[:20000]}', BOOKING_SCHEMA, max_tokens=2000)
