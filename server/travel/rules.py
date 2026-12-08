import json
from functools import lru_cache
from pathlib import Path

from .links import ADVICE, APPLY, CHECKED, ETIAS_NOTE

SCHENGEN = {
    'AT', 'BE', 'BG', 'HR', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IS', 'IT', 'LV',
    'LI', 'LT', 'LU', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'CH',
}

STATUS = {
    'f': 'visa_free',
    'a': 'visa_on_arrival',
    't': 'eta',
    'e': 'e_visa',
    'r': 'visa_required',
    'n': 'no_admission',
}

# Lower is easier. Used to pick the best of several passports.
RANK = ['visa_free', 'visa_on_arrival', 'eta', 'e_visa', 'visa_required', 'no_admission']


@lru_cache(maxsize=1)
def _data():
    path = Path(__file__).parent / 'data' / 'visa_rules.json'
    with path.open() as f:
        return json.load(f)


def source():
    return _data()['source']


def lookup(passport, dest):
    passport, dest = passport.upper(), dest.upper()
    if passport == dest:
        return {'status': 'home', 'days': None}
    raw = _data()['rules'].get(passport, {}).get(dest)
    if not raw:
        return {'status': 'unknown', 'days': None}
    days = int(raw[1:]) if len(raw) > 1 else None
    return {'status': STATUS[raw[0]], 'days': days}


def _ease(r):
    # Easiest status first; then no day limit; then the most days.
    days = r['days']
    return (RANK.index(r['status']), 0 if days is None else 1, -(days or 0))


def rule_for(passports, dest):
    """The easiest way in across all of a person's passports."""
    dest = dest.upper()
    best = None
    for p in passports:
        r = lookup(p, dest)
        r['passport'] = p.upper()
        if r['status'] == 'home':
            best = r
            break
        if r['status'] == 'unknown':
            continue
        if best is None or _ease(r) < _ease(best):
            best = r
    if best is None:
        best = {'status': 'unknown', 'days': None, 'passport': passports[0].upper() if passports else None}

    best['country'] = dest
    best['schengen'] = dest in SCHENGEN
    # Free movement (e.g. an EU passport in Schengen) has no day count.
    best['unlimited'] = best['status'] == 'home' or (best['status'] == 'visa_free' and best['days'] is None)
    apply = APPLY.get(dest)
    needs_apply = best['status'] in ('eta', 'e_visa', 'visa_required')
    best['apply_name'] = apply[0] if (apply and needs_apply) else None
    best['apply_url'] = apply[1] if (apply and needs_apply) else None
    best['advice_url'] = ADVICE.get(best['passport'] or '')
    best['note'] = ETIAS_NOTE if (best['schengen'] and not best['unlimited']) else ''
    best['checked'] = CHECKED
    return best
