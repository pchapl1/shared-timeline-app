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

      if (!title) {
        title = host.replace(/\.(com|net|org|co)$/, '');
      }
    } catch {
      // Not a link we can read; keep the text.
    }
  }

  return { title: title.slice(0, 255), link, latitude, longitude, address };
}
