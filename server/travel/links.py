"""Official places to apply, for destinations that need an e-visa or ETA.

Checked December 2026. The app always tells people to confirm on the
official site, because rules change.
"""

CHECKED = '2026-12'

APPLY = {
    'US': ('ESTA', 'https://esta.cbp.dhs.gov'),
    'CA': ('eTA', 'https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/eta.html'),
    'GB': ('UK ETA', 'https://www.gov.uk/guidance/apply-for-an-electronic-travel-authorisation-eta'),
    'AU': ('ETA or eVisitor', 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/electronic-travel-authority-601'),
    'NZ': ('NZeTA', 'https://www.immigration.govt.nz/new-zealand-visas/visas/visa/nzeta'),
    'KR': ('K-ETA', 'https://www.k-eta.go.kr'),
    'IL': ('ETA-IL', 'https://www.gov.il/en/departments/topics/eta-il'),
    'IN': ('e-Visa', 'https://indianvisaonline.gov.in/evisa/'),
    'TR': ('e-Visa', 'https://www.evisa.gov.tr'),
    'KE': ('eTA', 'https://www.etakenya.go.ke'),
    'LK': ('ETA', 'https://www.eta.gov.lk'),
    'VN': ('e-Visa', 'https://evisa.gov.vn'),
    'KH': ('e-Visa', 'https://www.evisa.gov.kh'),
    'EG': ('e-Visa', 'https://visa2egypt.gov.eg'),
    'AZ': ('e-Visa', 'https://evisa.gov.az'),
    'SA': ('e-Visa', 'https://visa.visitsaudi.com'),
    'TH': ('e-Visa', 'https://www.thaievisa.go.th'),
    'ID': ('e-VOA', 'https://evisa.imigrasi.go.id'),
    'TZ': ('e-Visa', 'https://visa.immigration.go.tz'),
    'RW': ('e-Visa', 'https://irembo.gov.rw'),
    'PK': ('e-Visa', 'https://visa.nadra.gov.pk'),
    'RU': ('e-Visa', 'https://evisa.kdmid.ru'),
}

# Each passport's own government travel advice, used when there is no
# apply link above (for example, a full visa from an embassy).
ADVICE = {
    'US': 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages.html',
    'GB': 'https://www.gov.uk/foreign-travel-advice',
    'IE': 'https://www.ireland.ie/en/dfa/overseas-travel/advice/',
    'CA': 'https://travel.gc.ca/travelling/advisories',
    'AU': 'https://www.smartraveller.gov.au/destinations',
    'NZ': 'https://www.safetravel.govt.nz/destinations',
}

ETIAS_NOTE = (
    'The EU’s ETIAS travel permit has not started yet. '
    'You don’t need to apply until the EU announces a start date.'
)
