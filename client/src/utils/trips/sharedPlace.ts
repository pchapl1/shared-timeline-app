// Reads a place out of something shared from another app (Apple Maps,
// Google Maps, Instagram, TikTok, Safari).

export type SharedPlace = {
  title: string;
  link: string;
  latitude: number | null;
  longitude: number | null;
  address: string;
};

const URL_PATTERN = /https?:\/\/[^\s]+/i;

function numberPair(value: string | null) {
  if (!value) return null;
  const [lat, lng] = value.split(',').map(Number);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

export function readSharedPlace(text: string): SharedPlace {
  const link = text.match(URL_PATTERN)?.[0] ?? '';
  const lines = text
    .replace(URL_PATTERN, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  let title = lines[0] ?? '';
  let address = lines.slice(1).join(', ');
  let latitude: number | null = null;
  let longitude: number | null = null;

  if (link) {
    try {
      const url = new URL(link);
      const host = url.hostname.replace(/^www\./, '');

      if (host.endsWith('maps.apple.com') || host.endsWith('maps.apple')) {
        const at = numberPair(url.searchParams.get('ll') ?? url.searchParams.get('coordinate'));
        if (at) {
          latitude = at.lat;
          longitude = at.lng;
        }
        title = url.searchParams.get('q') ?? url.searchParams.get('name') ?? title;
        address = url.searchParams.get('address') ?? address;
      }

      if (host.includes('google.') && url.pathname.includes('/maps/place/')) {
        const name = url.pathname.split('/maps/place/')[1]?.split('/')[0];
        if (name) title = decodeURIComponent(name.replace(/\+/g, ' '));
        const at = url.pathname.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (at) {
          latitude = Number(at[1]);
          longitude = Number(at[2]);
        }
      }

      // Google: /maps/search/<name>/@lat,lng or ?q=<name or lat,lng>
      if (host.includes('google.') && !latitude) {
        const at = url.pathname.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ?? null;
        const q = url.searchParams.get('q') ?? url.searchParams.get('query');
        const pair = numberPair(q);
        if (at) {
          latitude = Number(at[1]);
          longitude = Number(at[2]);
        } else if (pair) {
          latitude = pair.lat;
          longitude = pair.lng;
        }
        const searched = url.pathname.split('/maps/search/')[1]?.split('/')[0];
        if (searched && !/^-?\d/.test(searched)) title = decodeURIComponent(searched.replace(/\+/g, ' '));
        else if (q && !pair && !title) title = q;
      }

      // AllTrails: /trail/us/washington/discovery-park-loop-trail
      if (host.endsWith('alltrails.com')) {
        const slug = url.pathname.split('/').filter(Boolean).pop() ?? '';
        if (slug && url.pathname.includes('/trail/')) {
          title = slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        }
      }

      if (!title) {
        title = host.replace(/\.(com|net|org|co)$/, '');
      }
    } catch {
      // Not a link we can read; keep the text.
    }
  }

  return { title: title.slice(0, 255), link, latitude, longitude, address };
}

// Short links (maps.app.goo.gl, goo.gl/maps) hide the place: follow them
// once to the full Google Maps address. Anything else comes back as is.
export async function expandShortLink(link: string): Promise<string> {
  if (!/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(link)) return link;
  try {
    const res = await fetch(link, { method: 'GET' });
    return res.url || link;
  } catch {
    return link;
  }
}

export function isTrailLink(link: string) {
  return /alltrails\.com\/(trail|explore)/i.test(link);
}
