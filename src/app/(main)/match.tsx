import React, { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Image,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withDelay,
  withTiming,
  withRepeat,
  Easing,
  interpolate,
  runOnJS,
} from 'react-native-reanimated';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Tag } from '../../components/Tag';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../../lib/theme';
import haptics from '../../lib/haptics';
import { useAuth } from '../../lib/auth';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Confetti colors
const CONFETTI_COLORS = [
  COLORS.primary,
  COLORS.secondary,
  COLORS.accent,
  '#22C55E',
  '#EC4899',
  '#8B5CF6',
  '#3B82F6',
];

// Generate random confetti particles
function generateConfetti(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * SCREEN_WIDTH,
    size: Math.random() * 12 + 6,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    rotation: Math.random() * 360,
    delay: Math.random() * 500,
    duration: Math.random() * 2000 + 2000,
  }));
}

// Confetti particle component
function ConfettiPiece({ particle }: { particle: ReturnType<typeof generateConfetti>[0] }) {
  const translateY = useSharedValue(-50);
  const translateX = useSharedValue(0);
  const rotate = useSharedValue(particle.rotation);
  const opacity = useSharedValue(1);

  useEffect(() => {
    translateY.value = withDelay(
      particle.delay,
      withTiming(SCREEN_HEIGHT + 100, {
        duration: particle.duration,
        easing: Easing.out(Easing.quad),
      })
    );

    translateX.value = withDelay(
      particle.delay,
      withSequence(
        withTiming(particle.x < SCREEN_WIDTH / 2 ? -30 : 30, { duration: particle.duration / 4 }),
        withTiming(particle.x < SCREEN_WIDTH / 2 ? 30 : -30, { duration: particle.duration / 4 }),
        withTiming(0, { duration: particle.duration / 2 })
      )
    );

    rotate.value = withDelay(
      particle.delay,
      withRepeat(
        withTiming(particle.rotation + 360, { duration: 1000 }),
        -1
      )
    );

    opacity.value = withDelay(
      particle.delay + particle.duration - 500,
      withTiming(0, { duration: 500 })
    );
  }, [particle, translateY, translateX, rotate, opacity]);

  const style = useAnimatedStyle(() => ({
    position: 'absolute',
    left: particle.x,
    top: 0,
    width: particle.size,
    height: particle.size * 1.5,
    backgroundColor: particle.color,
    borderRadius: 2,
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { rotate: `${rotate.value}deg` },
    ],
    opacity: opacity.value,
  }));

  return <Animated.View style={style} />;
}

// Celebration stars component
function CelebrationStars() {
  const stars = useMemo(() => 
    Array.from({ length: 8 }, (_, i) => ({
      id: i,
      angle: (i * 45) * (Math.PI / 180),
      delay: i * 50,
    }))
  , []);

  return (
    <>
      {stars.map((star) => (
        <StarBurst key={star.id} angle={star.angle} delay={star.delay} />
      ))}
    </>
  );
}

function StarBurst({ angle, delay }: { angle: number; delay: number }) {
  const scale = useSharedValue(0);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(0);

  const distance = 80;

  useEffect(() => {
    scale.value = withDelay(
      delay + 300,
      withSequence(
        withSpring(1, { damping: 10, stiffness: 200 }),
        withDelay(500, withTiming(0, { duration: 300 }))
      )
    );

    translateX.value = withDelay(
      delay + 300,
      withSpring(Math.cos(angle) * distance, { damping: 15 })
    );

    translateY.value = withDelay(
      delay + 300,
      withSpring(Math.sin(angle) * distance, { damping: 15 })
    );

    opacity.value = withDelay(
      delay + 300,
      withSequence(
        withTiming(1, { duration: 100 }),
        withDelay(600, withTiming(0, { duration: 200 }))
      )
    );
  }, [angle, delay, scale, translateX, translateY, opacity]);

  const style = useAnimatedStyle(() => ({
    position: 'absolute',
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={style}>
      <Text style={styles.starEmoji}>⭐</Text>
    </Animated.View>
  );
}

export default function MatchScreen() {
  const router = useRouter();
  const { profile, householdMembers, user } = useAuth();
  const params = useLocalSearchParams<{
    name?: string;
    cuisine?: string;
    mealId?: string;
    photoUrl?: string;
  }>();

  // Animation values
  const cardScale = useSharedValue(0.5);
  const cardOpacity = useSharedValue(0);
  const titleScale = useSharedValue(0);
  const titleOpacity = useSharedValue(0);
  const glowOpacity = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const avatarsScale = useSharedValue(0);
  const buttonsOpacity = useSharedValue(0);
  const buttonsTranslateY = useSharedValue(30);

  // Confetti particles
  const confetti = useMemo(() => generateConfetti(50), []);

  const partner = householdMembers.find(m => m.id !== user?.id);
  const userName = profile?.name || 'You';
  const partnerName = partner?.name || 'Partner';

  // Celebration animation sequence
  useEffect(() => {
    // Haptic pattern for match
    const celebrateHaptics = async () => {
      await haptics.success();
      setTimeout(() => haptics.heavy(), 200);
      setTimeout(() => haptics.heavy(), 400);
    };
    celebrateHaptics();

    // Title animation (bouncy entrance)
    titleScale.value = withDelay(
      100,
      withSpring(1, { damping: 8, stiffness: 150 })
    );
    titleOpacity.value = withDelay(100, withTiming(1, { duration: 300 }));

    // Card animation (bouncy entrance)
    cardScale.value = withDelay(
      400,
      withSpring(1, { damping: 12, stiffness: 120 })
    );
    cardOpacity.value = withDelay(400, withTiming(1, { duration: 300 }));

    // Glow pulse animation
    glowOpacity.value = withDelay(
      600,
      withRepeat(
        withSequence(
          withTiming(0.6, { duration: 1000 }),
          withTiming(0.2, { duration: 1000 })
        ),
        -1,
        true
      )
    );

    // Pulse animation for card
    pulseScale.value = withDelay(
      800,
      withRepeat(
        withSequence(
          withTiming(1.02, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );

    // Avatars animation
    avatarsScale.value = withDelay(
      700,
      withSpring(1, { damping: 10, stiffness: 150 })
    );

    // Buttons animation
    buttonsOpacity.value = withDelay(900, withTiming(1, { duration: 400 }));
    buttonsTranslateY.value = withDelay(
      900,
      withSpring(0, { damping: 15, stiffness: 120 })
    );
  }, []);

  const titleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: titleScale.value }],
    opacity: titleOpacity.value,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: cardScale.value * pulseScale.value },
    ],
    opacity: cardOpacity.value,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const avatarsStyle = useAnimatedStyle(() => ({
    transform: [{ scale: avatarsScale.value }],
  }));

  const buttonsStyle = useAnimatedStyle(() => ({
    opacity: buttonsOpacity.value,
    transform: [{ translateY: buttonsTranslateY.value }],
  }));

  const mealName = params.name || 'Delicious Meal';
  const mealCuisine = params.cuisine || 'International';
  const photoUrl = params.photoUrl;

  const handleStartNew = () => {
    haptics.medium();
    router.replace('/(main)/swipe');
  };

  const handleGoHome = () => {
    haptics.light();
    router.replace('/(main)/home');
  };

  return (
    <View style={styles.container}>
      {/* Background gradient simulation */}
      <View style={styles.backgroundGradient}>
        <View style={styles.gradientTop} />
        <View style={styles.gradientMiddle} />
        <View style={styles.gradientBottom} />
      </View>

      {/* Confetti */}
      <View style={styles.confettiContainer} pointerEvents="none">
        {confetti.map((particle) => (
          <ConfettiPiece key={particle.id} particle={particle} />
        ))}
      </View>

      <SafeAreaView style={styles.content}>
        {/* Celebration Header */}
        <Animated.View style={[styles.celebration, titleStyle]}>
          <Text style={styles.confettiEmoji}>🎉</Text>
          <Text style={styles.matchTitle}>It's a Match!</Text>
          <Text style={styles.matchSubtitle}>
            You and {partnerName} both want this! 💕
          </Text>
        </Animated.View>

        {/* Matched Meal Card with Glow */}
        <View style={styles.cardContainer}>
          {/* Glow effect behind card */}
          <Animated.View style={[styles.cardGlow, glowStyle]} />

          {/* Celebration stars */}
          <View style={styles.starsContainer}>
            <CelebrationStars />
          </View>

          <Animated.View style={cardStyle}>
            <Card style={styles.mealCard}>
              {/* Image */}
              <View style={styles.imageContainer}>
                {photoUrl ? (
                  <Image
                    source={{ uri: photoUrl }}
                    style={styles.mealImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.imagePlaceholder}>
                    <Text style={styles.mealEmoji}>🍽️</Text>
                  </View>
                )}
              </View>

              {/* Meal info */}
              <View style={styles.mealInfo}>
                <Text style={styles.mealName}>{mealName}</Text>
                <Tag label={mealCuisine} variant="cuisine" />
              </View>
            </Card>
          </Animated.View>

          {/* Partner avatars overlapping the card */}
          <Animated.View style={[styles.partnersOverlay, avatarsStyle]}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {userName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.heartBadge}>
              <Text style={styles.heartEmoji}>❤️</Text>
            </View>
            <View style={[styles.avatar, styles.avatarPartner]}>
              <Text style={styles.avatarText}>
                {partnerName.charAt(0).toUpperCase()}
              </Text>
            </View>
          </Animated.View>
        </View>

        {/* Action Buttons */}
        <Animated.View style={[styles.actions, buttonsStyle]}>
          <Button
            title="Find Recipe 🍳"
            onPress={() => {
              haptics.medium();
              const query = encodeURIComponent(`${mealName} recipe`);
              Linking.openURL(`https://www.google.com/search?q=${query}`);
            }}
            variant="secondary"
            size="large"
            fullWidth
          />
          <Button
            title="Order Nearby 🛵"
            onPress={() => {
              haptics.medium();
              const query = encodeURIComponent(mealName);
              Linking.openURL(`https://www.doordash.com/search/store/${query}/`).catch(() => {
                Linking.openURL(`https://www.google.com/search?q=order+${query}+near+me`);
              });
            }}
            variant="primary"
            size="large"
            fullWidth
          />
          <View style={styles.secondaryActions}>
            <Button
              title="Swipe Again"
              onPress={handleStartNew}
              variant="outline"
              size="medium"
            />
            <Button
              title="Home"
              onPress={handleGoHome}
              variant="ghost"
              size="medium"
            />
          </View>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  backgroundGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  gradientTop: {
    flex: 0.3,
    backgroundColor: COLORS.accentLight,
  },
  gradientMiddle: {
    flex: 0.3,
    backgroundColor: COLORS.accentSoft,
  },
  gradientBottom: {
    flex: 0.4,
    backgroundColor: COLORS.background,
  },
  confettiContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
  },
  celebration: {
    alignItems: 'center',
    paddingTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  confettiEmoji: {
    fontSize: 56,
    marginBottom: SPACING.sm,
  },
  matchTitle: {
    ...TYPOGRAPHY.h1,
    fontSize: 36,
    color: COLORS.text,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  matchSubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  cardContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  cardGlow: {
    position: 'absolute',
    width: SCREEN_WIDTH - SPACING.lg * 2,
    height: 280,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.xl + 10,
    transform: [{ scale: 1.1 }],
  },
  starsContainer: {
    position: 'absolute',
    width: 1,
    height: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starEmoji: {
    fontSize: 24,
  },
  mealCard: {
    width: SCREEN_WIDTH - SPACING.xl * 2,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: COLORS.accent,
    ...SHADOWS.elevated,
  },
  imageContainer: {
    height: 180,
    backgroundColor: COLORS.surfaceElevated,
  },
  mealImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealEmoji: {
    fontSize: 72,
  },
  mealInfo: {
    padding: SPACING.lg,
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
  },
  mealName: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
    textAlign: 'center',
  },
  partnersOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: -SPACING.lg,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: COLORS.surface,
    ...SHADOWS.card,
  },
  avatarPartner: {
    backgroundColor: COLORS.secondary,
  },
  avatarText: {
    ...TYPOGRAPHY.h2,
    color: COLORS.surface,
  },
  heartBadge: {
    marginHorizontal: -SPACING.sm,
    zIndex: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.full,
    padding: SPACING.xs,
    ...SHADOWS.card,
  },
  heartEmoji: {
    fontSize: 24,
  },
  actions: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  secondaryActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
});
