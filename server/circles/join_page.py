from django.http import HttpResponse
from django.utils.html import escape

from .models import CircleJoinCode


def join_page(request, code):
    """What a friend sees when they tap an invite link in Messages."""
    jc = CircleJoinCode.objects.filter(code=code.upper(), active=True).select_related('circle', 'created_by').first()
    if jc and jc.trip_id:
        trip = jc.trip
        title = f'Join the {escape(trip.title)} trip on Timelines'
        body = (f'<p>{escape(jc.created_by.username)} invited you to plan <b>{escape(trip.title)}</b>'
                f' ({trip.start_date:%b %-d}{f" – {trip.end_date:%b %-d}" if trip.end_date else ""}) together: ideas, bookings and photos.</p>'
                f'<a class="btn" href="timelines://join/{jc.code}">Open in Timelines</a>'
                f'<p class="small">Don’t have the app yet? Install it, then tap this link again, '
                f'or enter the code <b>{jc.code}</b> on the Circles tab.</p>')
    elif jc:
        title = f'Join {escape(jc.circle.name)} on Timelines'
        body = (f'<p>{escape(jc.created_by.username)} invited you to share memories and plans in '
                f'<b>{escape(jc.circle.name)}</b>.</p>'
                f'<a class="btn" href="timelines://join/{jc.code}">Open in Timelines</a>'
                f'<p class="small">Don’t have the app yet? Install it, then tap this link again, '
                f'or enter the code <b>{jc.code}</b> on the Circles tab.</p>')
    else:
        title = 'This invite has expired'
        body = '<p>Ask for a new link.</p>'
    html = f'''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>{title}</title>
<meta property="og:title" content="{title}"><meta property="og:description" content="Tap to join on Timelines."><meta property="og:site_name" content="timelines">
<style>body{{margin:0;background:#170F2B;color:#FFF6EE;font:17px/1.5 -apple-system,system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center}}
main{{max-width:420px;padding:32px}}h1{{font-size:28px;line-height:1.15;margin:0 0 12px}}p{{color:#CDBBDD}}b{{color:#FFF6EE}}
.btn{{display:block;text-align:center;background:#FF8A3D;color:#170F2B;font-weight:700;padding:16px;border-radius:22px;text-decoration:none;margin:24px 0}}
.small{{font-size:14px}}</style></head><body><main><h1>{title}</h1>{body}</main></body></html>'''
    resp = HttpResponse(html)
    resp['X-Robots-Tag'] = 'noindex'
    resp['Referrer-Policy'] = 'no-referrer'
    return resp
