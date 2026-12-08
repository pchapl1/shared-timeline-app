// Which moments you want to hear about, and circles to mute. The server
// checks these before every push.

import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, ScrollView, Switch, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { BackLink, Row } from '@/components/me/PageBits';
import { useCircles } from '@/hooks/circles/useCircles';
import { useMe, useUpdateMe } from '@/hooks/me/useMe';
import { colors } from '@/theme/colors';
import { meStyles as styles } from '@/styles/me/meStyles';
import { SOMEDAY_NAME } from '@/utils/someday/somedayMeta';

import { pushStatus, registerForPush } from '@/utils/push/push';

import type { NotificationPrefs } from '@/types/me';

type Key = Exclude<keyof NotificationPrefs, 'muted_circles'>;

const MOMENTS: { key: Key; title: string; meta: string }[] = [
  { key: 'new_memories', title: 'New memories', meta: 'When someone adds to a circle' },
  { key: 'replies', title: 'Replies to you', meta: 'Comments on your memories and ideas' },
  { key: 'trip_countdown', title: 'Trip countdown', meta: 'A week and a day before you go' },
  { key: 'weather', title: 'Weather heads-ups', meta: 'A packing note before trips, and rain on your plans' },
  { key: 'on_this_day', title: 'On this day', meta: 'A memory from years ago' },
  { key: 'invites', title: 'Invites', meta: 'Circles and gatherings' },
  { key: 'nearby', title: `Near a ${SOMEDAY_NAME} place`, meta: 'When you’re close to something on your list' },
];

export default function NotificationsScreen() {
  const { data: me } = useMe();
  const { data: circles = [] } = useCircles();
  const update = useUpdateMe();
  const prefs = me?.notifications;
  const [phone, setPhone] = useState<'on' | 'off' | 'blocked'>('off');

  const refresh = useCallback(() => {
    pushStatus().then(setPhone).catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  async function turnOnPhone() {
    if (phone === 'blocked') {
      Linking.openSettings();
      return;
    }
    await registerForPush({ ask: true });
    refresh();
  }

  function toggle(key: Key, value: boolean) {
    update.mutate({ notifications: { [key]: value } });
  }

  function toggleCircle(id: number, on: boolean) {
    const muted = new Set(prefs?.muted_circles ?? []);
    if (on) muted.delete(id);
    else muted.add(id);
    update.mutate({ notifications: { muted_circles: [...muted] } });
  }

  const sw = (value: boolean, onChange: (v: boolean) => void) => (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ true: colors.success, false: colors.surfaceMuted }}
      thumbColor={colors.text}
    />
  );

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <BackLink label="Back" />
      <AppText style={styles.pageTitle}>Notifications</AppText>

      <AppText style={styles.group}>THIS PHONE</AppText>
      <View style={styles.list}>
        <Row
          title="Alerts on this phone"
          meta={
            phone === 'on'
              ? 'On'
              : phone === 'blocked'
                ? 'Off in iPhone Settings. Tap to open them'
                : 'Off. Tap to turn on'
          }
          last
          onPress={phone === 'on' ? undefined : turnOnPhone}
        />
      </View>

      <AppText style={styles.group}>MOMENTS</AppText>
      <View style={styles.list}>
        {MOMENTS.map((moment, index) => (
          <Row
            key={moment.key}
            title={moment.title}
            meta={moment.meta}
            last={index === MOMENTS.length - 1}
            right={sw(!!prefs?.[moment.key], (value) => toggle(moment.key, value))}
          />
        ))}
      </View>

      {circles.length > 0 && (
        <>
          <AppText style={styles.group}>CIRCLES</AppText>
          <View style={styles.list}>
            {circles.map((circle, index) => {
              const on = !prefs?.muted_circles.includes(circle.id);
              return (
                <Row
                  key={circle.id}
                  title={circle.name}
                  meta={on ? 'On' : 'Muted'}
                  last={index === circles.length - 1}
                  right={sw(on, (value) => toggleCircle(circle.id, value))}
                />
              );
            })}
          </View>
        </>
      )}

      <AppText style={styles.note}>
        Muting a circle stops its alerts but keeps everything in the app.
      </AppText>
    </ScrollView>
  );
}
