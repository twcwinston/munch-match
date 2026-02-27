import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withSequence,
  withTiming,
  FadeInDown,
  FadeIn,
} from 'react-native-reanimated';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Tag } from '../../components/Tag';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../../lib/theme';
import haptics from '../../lib/haptics';
import { useSession } from '../../hooks/useSession';
import type { Meal } from '../../lib/types';

const AnimatedCard = Animated.createAnimatedComponent(Card);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Encouragement messages
const ENCOURAGEMENTS = [
  { emoji: '😅', title: "No Match This Time", message: "Don't worry — there are plenty more dishes to explore!" },
  { emoji: '🤔', title: "Couldn't Agree?", message: "Hey, that happens! Why not try being a bit more adventurous?" },
  { emoji: '💪', title: "Almost There!", message: "You were close on a few! Try again with fresh eyes." },
  { emoji: '🍳', title: "Picky Eaters Unite!", message: "Good taste takes time. Let's find your perfect match!" },
];

interface TopPickCardProps {
  meal: Meal;
  index: number;
  onPress?: () => void;
}

function TopPickCard({ meal, index, onPress }: TopPickCardProps) {
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    scale.value = withSpring(0.95, { damping: 15 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      entering={FadeInDown.delay(300 + index * 100).springify()}
      style={animatedStyle}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <Card style={styles.topPickCard}>
          <View style={styles.topPickContent}>
            {/* Image or Emoji */}
            <View style={styles.topPickImage}>
              {meal.photo_url ? (
                <Image
                  source={{ uri: meal.photo_url }}
                  style={styles.topPickImageStyle}
                  resizeMode="cover"
                />
              ) : (
                <Text style={styles.topPickEmoji}>🍽️</Text>
              )}
            </View>

            {/* Info */}
            <View style={styles.topPickInfo}>
              <Text style={styles.topPickName} numberOfLines={1}>
                {meal.name}
              </Text>
              <View style={styles.topPickMeta}>
                <Tag label={meal.cuisine} variant="cuisine" />
              </View>
            </View>

            {/* Status indicator */}
            <View style={styles.topPickStatus}>
              <Text style={styles.almostText}>Almost!</Text>
              <Text style={styles.heartEmoji}>💔</Text>
            </View>
          </View>
        </Card>
      </Pressable>
    </Animated.View>
  );
}

export default function NoMatchScreen() {
  const router = useRouter();
  const { getTopPicks, startSession, endSession } = useSession();
  const [topPicks, setTopPicks] = useState<Meal[]>([]);

  // Random encouragement
  const encouragement = useMemo(() => 
    ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)]
  , []);

  // Animation values
  const illustrationScale = useSharedValue(0);
  const illustrationRotate = useSharedValue(-10);

  useEffect(() => {
    // Fetch top picks
    const picks = getTopPicks();
    setTopPicks(picks);

    // Gentle shake animation for illustration
    illustrationScale.value = withSpring(1, { damping: 10, stiffness: 100 });
    illustrationRotate.value = withSequence(
      withTiming(-5, { duration: 100 }),
      withTiming(5, { duration: 200 }),
      withTiming(-3, { duration: 200 }),
      withTiming(3, { duration: 200 }),
      withTiming(0, { duration: 200 })
    );

    // Light haptic to indicate no match
    haptics.warning();
  }, [getTopPicks, illustrationScale, illustrationRotate]);

  const illustrationStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: illustrationScale.value },
      { rotate: `${illustrationRotate.value}deg` },
    ],
  }));

  const handleTryAgain = async () => {
    haptics.medium();
    // End current session and start fresh
    await endSession();
    router.replace('/(main)/swipe');
  };

  const handleGoHome = () => {
    haptics.light();
    router.replace('/(main)/home');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Illustration */}
        <Animated.View style={[styles.illustration, illustrationStyle]}>
          <Text style={styles.emoji}>{encouragement.emoji}</Text>
        </Animated.View>

        {/* Message */}
        <Animated.Text 
          entering={FadeIn.delay(200)}
          style={styles.title}
        >
          {encouragement.title}
        </Animated.Text>
        <Animated.Text 
          entering={FadeIn.delay(300)}
          style={styles.subtitle}
        >
          {encouragement.message}
        </Animated.Text>

        {/* Top Picks Section */}
        {topPicks.length > 0 && (
          <Animated.View 
            entering={FadeInDown.delay(400)}
            style={styles.topPicksSection}
          >
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Almost Matched 💫</Text>
              <Text style={styles.sectionSubtitle}>
                At least one of you liked these
              </Text>
            </View>

            <View style={styles.topPicksList}>
              {topPicks.map((meal, index) => (
                <TopPickCard
                  key={meal.id}
                  meal={meal}
                  index={index}
                />
              ))}
            </View>
          </Animated.View>
        )}

        {/* Tips Card */}
        <Animated.View entering={FadeInDown.delay(500)}>
          <Card style={styles.tipsCard}>
            <Text style={styles.tipsTitle}>💡 Tips for Better Matches</Text>
            <View style={styles.tipsList}>
              <View style={styles.tipItem}>
                <View style={styles.tipBullet}>
                  <Text style={styles.tipBulletText}>1</Text>
                </View>
                <Text style={styles.tipText}>
                  Try being more open-minded with cuisines you don't usually pick
                </Text>
              </View>
              <View style={styles.tipItem}>
                <View style={styles.tipBullet}>
                  <Text style={styles.tipBulletText}>2</Text>
                </View>
                <Text style={styles.tipText}>
                  Use Super Like ⭐ on your absolute favorites — your partner will see it!
                </Text>
              </View>
              <View style={styles.tipItem}>
                <View style={styles.tipBullet}>
                  <Text style={styles.tipBulletText}>3</Text>
                </View>
                <Text style={styles.tipText}>
                  Swipe together at the same time for faster matches
                </Text>
              </View>
            </View>
          </Card>
        </Animated.View>

        {/* Fun stats if available */}
        <Animated.View 
          entering={FadeInDown.delay(600)}
          style={styles.statsContainer}
        >
          <View style={styles.statItem}>
            <Text style={styles.statEmoji}>👍</Text>
            <Text style={styles.statValue}>{topPicks.length}</Text>
            <Text style={styles.statLabel}>Close calls</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statEmoji}>🔄</Text>
            <Text style={styles.statValue}>∞</Text>
            <Text style={styles.statLabel}>More tries</Text>
          </View>
        </Animated.View>
      </ScrollView>

      {/* Actions */}
      <Animated.View 
        entering={FadeInDown.delay(700)}
        style={styles.actions}
      >
        <Button
          title="Try Again 🔄"
          onPress={handleTryAgain}
          variant="primary"
          size="large"
          fullWidth
        />
        {topPicks.length > 0 && (
          <Button
            title="Just Pick One 🎲"
            onPress={() => {
              haptics.heavy();
              const randomPick = topPicks[Math.floor(Math.random() * topPicks.length)];
              router.replace({
                pathname: '/(main)/match',
                params: {
                  name: randomPick.name,
                  cuisine: randomPick.cuisine,
                  mealId: randomPick.id,
                  photoUrl: randomPick.photo_url || '',
                },
              });
            }}
            variant="outline"
            size="large"
            fullWidth
          />
        )}
        <Button
          title="Back to Home"
          onPress={handleGoHome}
          variant="ghost"
          size="medium"
        />
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
  },
  illustration: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  emoji: {
    fontSize: 80,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
    paddingHorizontal: SPACING.md,
  },
  topPicksSection: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
  },
  sectionSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },
  topPicksList: {
    gap: SPACING.sm,
  },
  topPickCard: {
    padding: SPACING.sm,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  topPickContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topPickImage: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceElevated,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topPickImageStyle: {
    width: '100%',
    height: '100%',
  },
  topPickEmoji: {
    fontSize: 28,
  },
  topPickInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  topPickName: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  topPickMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  topPickStatus: {
    alignItems: 'center',
    marginLeft: SPACING.sm,
  },
  almostText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  heartEmoji: {
    fontSize: 20,
  },
  tipsCard: {
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  tipsTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  tipsList: {
    gap: SPACING.md,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  tipBullet: {
    width: 24,
    height: 24,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  tipBulletText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.surface,
    fontFamily: 'Nunito_700Bold',
  },
  tipText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    flex: 1,
    lineHeight: 22,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.card,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statEmoji: {
    fontSize: 24,
    marginBottom: SPACING.xs,
  },
  statValue: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
  },
  statLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  statDivider: {
    width: 1,
    height: 48,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.md,
  },
  actions: {
    padding: SPACING.lg,
    paddingTop: SPACING.sm,
    gap: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
});
