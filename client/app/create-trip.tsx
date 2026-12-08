import { useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Plane, User } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';

import { AppScreen } from '@/components/ui/layout/AppScreen';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';

import { useCircles } from '@/hooks/circles/useCircles';
import { getJustMeCircle } from '@/services/circles';

import { colors } from '@/theme/colors';
import { createPickerStyles as styles } from '@/styles/createPickerStyles';

import type { Circle } from '@/types/circle';

export default function CreateTripScreen() {
  const { data: allCircles = [], isLoading } = useCircles();
  const queryClient = useQueryClient();
  const [opening, setOpening] = useState(false);
  const circles = allCircles.filter((c) => c.circle_type !== 'solo');

  async function handleJustMe() {
    if (opening) return;
    setOpening(true);
    try {
      const circle = await getJustMeCircle();
      queryClient.invalidateQueries({ queryKey: ['circles'] });
      handleSelectCircle(circle);
    } finally {
      setOpening(false);
    }
  }

  function handleSelectCircle(circle: Circle) {
    router.push({
      pathname: '/circles/[id]/add-trip',
      params: {
        id: String(circle.id),
      },
    });
  }

  return (
    <AppScreen padded={false}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <BackButton onPress={() => router.back()} />

        <View style={styles.header}>
          <View style={styles.iconBubble}>
            <Plane size={24} color={colors.primary} />
          </View>

          <AppText variant="h1">Who's going?</AppText>

          <AppText
            variant="bodySmall"
            color={colors.textMuted}
            style={styles.subtitle}
          >
            Plan it on your own, or with one of your circles.
          </AppText>
        </View>

        <TouchableOpacity activeOpacity={0.9} onPress={handleJustMe}>
          <AppCard style={styles.circleCard}>
            <View style={styles.circleRow}>
              <View style={styles.circleAvatar}>
                <User size={18} color={colors.primary} />
              </View>
              <View style={styles.circleInfo}>
                <AppText variant="bodyStrong">Just me</AppText>
                <AppText variant="bodySmall" color={colors.textMuted}>
                  {opening ? 'Opening…' : 'Plan on your own. Invite people any time.'}
                </AppText>
              </View>
              <AppText variant="bodyStrong" color={colors.textSubtle}>→</AppText>
            </View>
          </AppCard>
        </TouchableOpacity>

        {isLoading ? (
          <AppCard>
            <AppText
              variant="bodySmall"
              color={colors.textMuted}
              style={styles.centerText}
            >
              Loading circles...
            </AppText>
          </AppCard>
        ) : (
          circles.map((circle) => (
            <TouchableOpacity
              key={circle.id}
              activeOpacity={0.9}
              onPress={() => handleSelectCircle(circle)}
            >
              <AppCard style={styles.circleCard}>
                <View style={styles.circleRow}>
                  <View style={styles.circleAvatar}>
                    <AppText variant="bodyStrong" color={colors.primary}>
                      {circle.name.charAt(0).toUpperCase()}
                    </AppText>
                  </View>

                  <View style={styles.circleInfo}>
                    <AppText variant="bodyStrong">
                      {circle.name}
                    </AppText>

                    <AppText variant="bodySmall" color={colors.textMuted}>
                      {circle.memory_count} memories • {circle.trip_count} trips
                    </AppText>
                  </View>

                  <AppText variant="bodyStrong" color={colors.textSubtle}>
                    →
                  </AppText>
                </View>
              </AppCard>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </AppScreen>
  );
}