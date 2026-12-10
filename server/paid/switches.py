"""Plus extras that cost money to run. They are built but OFF until there
are users (Phillip, Dec 8). Each needs BOTH:
  1. its name in the PAID_FEATURES env var (comma separated), and
  2. the keys for the paid service it uses.

  ai_day_planner  ANTHROPIC_API_KEY                      (Claude API, per use)
  email_bookings  ANTHROPIC_API_KEY, INBOUND_EMAIL_SECRET,
                  INBOUND_EMAIL_DOMAIN                   (email routing + Claude)
  flight_alerts   FLIGHT_API_KEY                         (flight data provider)

To switch one on: add `anthropic` to requirements.txt (the AI ones), set the
keys as Fly secrets, add the name to PAID_FEATURES, deploy. For flight
alerts also fill in paid/flights.py and schedule `manage.py check_flights`.
Nothing here runs, and nothing is billed, while they're off.
"""

import os

NEEDS = {
    'ai_day_planner': ['ANTHROPIC_API_KEY'],
    'email_bookings': ['ANTHROPIC_API_KEY', 'INBOUND_EMAIL_SECRET', 'INBOUND_EMAIL_DOMAIN'],
    'flight_alerts': ['FLIGHT_API_KEY'],
}


def enabled_names():
    return {n.strip() for n in os.environ.get('PAID_FEATURES', '').split(',') if n.strip()}


def is_on(name):
    return name in enabled_names() and all(os.environ.get(k) for k in NEEDS.get(name, []))


def all_switches():
    return {name: is_on(name) for name in NEEDS}
