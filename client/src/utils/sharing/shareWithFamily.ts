// "Share with family": a private web page anyone with the link can open,
// no app or account needed. Tapping again lets you turn the link off.

import { Alert, Share } from 'react-native';

import { createShareLink, getShareLinks, turnOffShareLink, type ShareLink } from '@/services/sharing';
import { canUse } from '@/utils/plus/plus';

type Target = { kind: 'trip'; trip: number } | { kind: 'year'; year: number };

function send(link: ShareLink, what: string) {
  return Share.share({ message: `${what} on Timelines: ${link.url}`, url: link.url });
}

export async function shareWithFamily(target: Target, what: string) {
  if (!canUse('share_link')) return;
  try {
    const all = await getShareLinks();
    const existing = all.find(
      (l) => l.active && l.kind === target.kind
        && (target.kind === 'trip' ? l.trip === target.trip : l.year === target.year),
    );
    if (!existing) {
      const link = await createShareLink(target);
      await send(link, what);
      return;
    }
    const opened = existing.views === 1 ? 'once' : `${existing.views} times`;
    Alert.alert(
      'Shared with a link',
      `Anyone with the link can see ${what.toLowerCase()}, without the app. It has been opened ${opened}.`,
      [
        { text: 'Share the link again', onPress: () => { send(existing, what); } },
        {
          text: 'Turn the link off',
          style: 'destructive',
          onPress: () => {
            turnOffShareLink(existing.id)
              .then(() => Alert.alert('Link turned off', 'Nobody can open it any more.'))
              .catch(() => Alert.alert('Could not turn it off', 'Try again in a moment.'));
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  } catch {
    Alert.alert('Could not make a link', 'Check your connection and try again.');
  }
}
