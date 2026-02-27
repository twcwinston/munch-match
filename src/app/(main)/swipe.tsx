import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { Card } from '../../components/Card';
import { Tag } from '../../components/Tag';
import { Button } from '../../components/Button';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS, MIN_TOUCH_TARGET } from '../../lib/theme';
import haptics from '../../lib/haptics';
import { useSession } from '../../hooks/useSession';
import { useAuth } from '../../lib/auth';
import type { Meal } from '../../lib/types';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - SPACING.lg * 2;
const CARD_HEIGHT = SCREEN_HEIGHT * 0.55;
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;
const SWIPE_VELOCITY = 500;

// Prep type icons and labels
const PREP_TYPE_CONFIG = {
  homemade: { icon: '🏠', label: 'Homemade' },
  takeout: { icon: '🛵', label: 'Takeout' },
  either: { icon: '🍽️', label: 'Either' },
};

// Cuisine colors for badges
const CUISINE_COLORS: Record<string, string> = {
  Italian: '#E11D48',
  Indian: '#F59E0B',
  Mexican: '#22C55E',
  Chinese: '#EF4444',
  Japanese: '#EC4899',
  Thai: '#8B5CF6',
  American: '#3B82F6',
  Mediterranean: '#0D9488',
  Korean: '#F97316',
  Vietnamese: '#10B981',
  Greek: '#06B6D4',
  French: '#8B5CF6',
  default: '#6366F1',
};

function getCuisineColor(cuisine: string): string {
  return CUISINE_COLORS[cuisine] || CUISINE_COLORS.default;
}

interface SwipeableCardProps {
  meal: Meal;
  isFirst: boolean;
  onSwipe: (direction: 'left' | 'right' | 'skip') => void;
}

function SwipeableCard({ meal, isFirst, onSwipe }: SwipeableCardProps) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const rotation = useSharedValue(0);
  const scale = useSharedValue(isFirst ? 1 : 0.95);
  const opacity = useSharedValue(isFirst ? 1 : 0.5);

  // Update scale and opacity when card becomes first
  useEffect(() => {
    scale.value = withSpring(isFirst ? 1 : 0.95, { damping: 15, stiffness: 150 });
    opacity.value = withTiming(isFirst ? 1 : 0.5, { duration: 200 });
  }, [isFirst, scale, opacity]);

  const handleSwipeComplete = useCallback((direction: 'left' | 'right' | 'skip') => {
    onSwipe(direction);
  }, [onSwipe]);

  const panGesture = Gesture.Pan()
    .enabled(isFirst)
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY;
      rotation.value = interpolate(
        event.translationX,
        [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
        [-15, 0, 15],
        Extrapolation.CLAMP
      );
    })
    .onEnd((event) => {
      const velocityX = event.velocityX;
      const velocityY = event.velocityY;

      // Check for swipe right
      if (translateX.value > SWIPE_THRESHOLD || velocityX > SWIPE_VELOCITY) {
        translateX.value = withTiming(SCREEN_WIDTH * 1.5, { duration: 300 });
        rotation.value = withTiming(20, { duration: 300 });
        runOnJS(haptics.heavy)();
        runOnJS(handleSwipeComplete)('right');
        return;
      }

      // Check for swipe left
      if (translateX.value < -SWIPE_THRESHOLD || velocityX < -SWIPE_VELOCITY) {
        translateX.value = withTiming(-SCREEN_WIDTH * 1.5, { duration: 300 });
        rotation.value = withTiming(-20, { duration: 300 });
        runOnJS(haptics.light)();
        runOnJS(handleSwipeComplete)('left');
        return;
      }

      // Check for swipe down (skip)
      if (translateY.value > SWIPE_THRESHOLD || velocityY > SWIPE_VELOCITY) {
        translateY.value = withTiming(SCREEN_HEIGHT, { duration: 300 });
        runOnJS(haptics.selection)();
        runOnJS(handleSwipeComplete)('skip');
        return;
      }

      // Snap back
      translateX.value = withSpring(0, { damping: 20, stiffness: 200 });
      translateY.value = withSpring(0, { damping: 20, stiffness: 200 });
      rotation.value = withSpring(0, { damping: 20, stiffness: 200 });
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${rotation.value}deg` },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  // Like/Nope overlay opacity based on drag
  const likeOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [0, SWIPE_THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP
    ),
  }));

  const nopeOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, 0],
      [1, 0],
      Extrapolation.CLAMP
    ),
  }));

  const skipOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateY.value,
      [0, SWIPE_THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP
    ),
  }));

  const prepConfig = PREP_TYPE_CONFIG[meal.prep_type] || PREP_TYPE_CONFIG.either;
  const cuisineColor = getCuisineColor(meal.cuisine);

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={[styles.cardWrapper, cardStyle]}>
        <Card style={styles.card}>
          {/* Image or Placeholder */}
          <View style={styles.imageContainer}>
            {meal.photo_url ? (
              <Image
                source={{ uri: meal.photo_url }}
                style={styles.image}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Text style={styles.placeholderEmoji}>🍽️</Text>
              </View>
            )}

            {/* Gradient overlay at bottom */}
            <View style={styles.gradientOverlay} />

            {/* Cuisine badge (top-left) */}
            <View style={[styles.cuisineBadge, { backgroundColor: cuisineColor + 'E6' }]}>
              <Text style={styles.cuisineText}>{meal.cuisine}</Text>
            </View>

            {/* Prep type indicator (top-right) */}
            <View style={styles.prepBadge}>
              <Text style={styles.prepIcon}>{prepConfig.icon}</Text>
              <Text style={styles.prepText}>{prepConfig.label}</Text>
            </View>

            {/* Swipe overlays */}
            <Animated.View style={[styles.overlay, styles.likeOverlay, likeOpacity]}>
              <View style={styles.overlayBadge}>
                <Text style={styles.overlayText}>YUM! 😋</Text>
              </View>
            </Animated.View>

            <Animated.View style={[styles.overlay, styles.nopeOverlay, nopeOpacity]}>
              <View style={[styles.overlayBadge, styles.nopeBadge]}>
                <Text style={[styles.overlayText, styles.nopeText]}>NOPE 👎</Text>
              </View>
            </Animated.View>

            <Animated.View style={[styles.overlay, styles.skipOverlay, skipOpacity]}>
              <View style={[styles.overlayBadge, styles.skipBadgeOverlay]}>
                <Text style={[styles.overlayText, styles.skipText]}>MAYBE 🤔</Text>
              </View>
            </Animated.View>
          </View>

          {/* Content */}
          <View style={styles.content}>
            <Text style={styles.mealName} numberOfLines={2}>
              {meal.name}
            </Text>

            {/* Dietary tags */}
            <View style={styles.tagsContainer}>
              {(meal.dietary_tags || []).slice(0, 3).map((tag, index) => (
                <Tag key={index} label={tag} variant="dietary" />
              ))}
            </View>
          </View>
        </Card>
      </Animated.View>
    </GestureDetector>
  );
}

export default function SwipeScreen() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const {
    session,
    meals,
    currentIndex,
    loading,
    error,
    isPartnerSwiping,
    matchedMeal,
    startSession,
    recordSwipe,
    endSession,
  } = useSession();

  const [isInitializing, setIsInitializing] = useState(true);

  // Initialize session on mount
  useEffect(() => {
    const init = async () => {
      setIsInitializing(true);
      await startSession();
      setIsInitializing(false);
    };
    init();
  }, [startSession]);

  // Navigate to match screen when a match is found
  useEffect(() => {
    if (matchedMeal) {
      haptics.success();
      router.replace({
        pathname: '/(main)/match',
        params: {
          name: matchedMeal.name,
          cuisine: matchedMeal.cuisine,
          mealId: matchedMeal.id,
          photoUrl: matchedMeal.photo_url || '',
        },
      });
    }
  }, [matchedMeal, router]);

  const handleSwipe = useCallback(async (direction: 'left' | 'right' | 'skip') => {
    const currentMeal = meals[currentIndex];
    if (!currentMeal) return;

    // Map direction to database format
    const dbDirection = direction === 'skip' ? 'skip' : direction;
    
    // Record the swipe (this also advances the index)
    await recordSwipe(currentMeal.id, dbDirection as any);

    // Check if deck is exhausted
    if (currentIndex >= meals.length - 1) {
      router.replace('/(main)/no-match');
    }
  }, [meals, currentIndex, recordSwipe, router]);

  const handleDone = useCallback(async () => {
    haptics.medium();
    await endSession();
    router.replace('/(main)/no-match');
  }, [endSession, router]);

  const handleActionButton = useCallback((direction: 'left' | 'right' | 'superlike') => {
    const currentMeal = meals[currentIndex];
    if (!currentMeal) return;

    if (direction === 'superlike') {
      haptics.heavy();
      recordSwipe(currentMeal.id, 'superlike');
    } else {
      handleSwipe(direction);
    }

    // Check if deck is exhausted
    if (currentIndex >= meals.length - 1) {
      setTimeout(() => router.replace('/(main)/no-match'), 400);
    }
  }, [meals, currentIndex, recordSwipe, handleSwipe, router]);

  // Loading state
  if (isInitializing || loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Animated.View style={styles.loadingCard}>
            <Text style={styles.loadingEmoji}>🍽️</Text>
            <Text style={styles.loadingText}>Loading delicious meals...</Text>
          </Animated.View>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorEmoji}>😕</Text>
          <Text style={styles.errorTitle}>Oops!</Text>
          <Text style={styles.errorText}>{error}</Text>
          <Button
            title="Try Again"
            onPress={() => startSession()}
            variant="primary"
            size="large"
          />
          <Button
            title="Go Home"
            onPress={() => router.replace('/(main)/home')}
            variant="ghost"
            size="medium"
          />
        </View>
      </SafeAreaView>
    );
  }

  // Current and next meals for card stack
  const visibleMeals = meals.slice(currentIndex, currentIndex + 3);
  const currentMeal = meals[currentIndex];
  const deckExhausted = currentIndex >= meals.length;

  return (
    <SafeAreaView style={styles.container}>
      {/* Status Bar */}
      <View style={styles.statusBar}>
        <View style={styles.partnerStatus}>
          <View
            style={[
              styles.statusDot,
              isPartnerSwiping ? styles.statusOnline : styles.statusOffline,
            ]}
          />
          <Text style={styles.statusText}>
            {isPartnerSwiping ? 'Partner is swiping' : 'Waiting for partner'}
          </Text>
        </View>
        <Text style={styles.cardCount}>
          {Math.min(currentIndex + 1, meals.length)} / {meals.length}
        </Text>
      </View>

      {/* Card Stack Area */}
      <View style={styles.cardArea}>
        {!deckExhausted && visibleMeals.length > 0 ? (
          <View style={styles.cardStack}>
            {visibleMeals.map((meal, index) => (
              <View
                key={meal.id}
                style={[
                  styles.cardPosition,
                  { zIndex: visibleMeals.length - index },
                ]}
              >
                <SwipeableCard
                  meal={meal}
                  isFirst={index === 0}
                  onSwipe={handleSwipe}
                />
              </View>
            )).reverse()}
          </View>
        ) : (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🍽️</Text>
            <Text style={styles.emptyText}>No more meals to swipe!</Text>
            <Text style={styles.emptySubtext}>
              Wait for your partner or check your results
            </Text>
          </Card>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        {/* Done Button */}
        <Pressable
          onPress={handleDone}
          style={({ pressed }) => [
            styles.doneButton,
            pressed && styles.doneButtonPressed,
          ]}
          accessibilityLabel="End session"
        >
          <Text style={styles.doneText}>Done</Text>
        </Pressable>

        {/* Main Actions */}
        {!deckExhausted && (
          <View style={styles.mainActions}>
            {/* Reject */}
            <Pressable
              onPress={() => handleActionButton('left')}
              style={({ pressed }) => [
                styles.actionButton,
                styles.rejectButton,
                pressed && styles.actionButtonPressed,
              ]}
              accessibilityLabel="Reject meal"
            >
              <Text style={styles.actionIcon}>✕</Text>
            </Pressable>

            {/* Super Like */}
            <Pressable
              onPress={() => handleActionButton('superlike')}
              style={({ pressed }) => [
                styles.actionButton,
                styles.superButton,
                pressed && styles.actionButtonPressed,
              ]}
              accessibilityLabel="Super like meal"
            >
              <Text style={styles.actionIcon}>⭐</Text>
            </Pressable>

            {/* Accept */}
            <Pressable
              onPress={() => handleActionButton('right')}
              style={({ pressed }) => [
                styles.actionButton,
                styles.acceptButton,
                pressed && styles.actionButtonPressed,
              ]}
              accessibilityLabel="Like meal"
            >
              <Text style={styles.actionIcon}>💚</Text>
            </Pressable>
          </View>
        )}

        {/* Swipe hints */}
        <View style={styles.hintsContainer}>
          <Text style={styles.hintText}>← Nope</Text>
          <Text style={styles.hintText}>↓ Maybe</Text>
          <Text style={styles.hintText}>Yum! →</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  partnerStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: RADIUS.full,
  },
  statusOnline: {
    backgroundColor: COLORS.success,
  },
  statusOffline: {
    backgroundColor: COLORS.textMuted,
  },
  statusText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  cardCount: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    ...SHADOWS.card,
  },
  cardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  cardStack: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    position: 'relative',
  },
  cardPosition: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  cardWrapper: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  },
  card: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: COLORS.border,
    ...SHADOWS.elevated,
  },
  imageContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: COLORS.surfaceElevated,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceElevated,
  },
  placeholderEmoji: {
    fontSize: 80,
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: 'transparent',
    // Simulated gradient with opacity
    borderTopWidth: 0,
  },
  cuisineBadge: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  cuisineText: {
    ...TYPOGRAPHY.caption,
    fontFamily: 'Nunito_700Bold',
    color: COLORS.surface,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  prepBadge: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    ...SHADOWS.card,
  },
  prepIcon: {
    fontSize: 14,
  },
  prepText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text,
    fontFamily: 'Nunito_600SemiBold',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  likeOverlay: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
  },
  nopeOverlay: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  skipOverlay: {
    backgroundColor: 'rgba(148, 163, 184, 0.1)',
  },
  overlayBadge: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: RADIUS.lg,
    borderWidth: 4,
    borderColor: COLORS.success,
    backgroundColor: 'rgba(255,255,255,0.95)',
    transform: [{ rotate: '-15deg' }],
  },
  nopeBadge: {
    borderColor: COLORS.danger,
    transform: [{ rotate: '15deg' }],
  },
  skipBadgeOverlay: {
    borderColor: COLORS.skip,
    transform: [{ rotate: '0deg' }],
  },
  overlayText: {
    ...TYPOGRAPHY.h2,
    color: COLORS.success,
    fontWeight: '800',
    letterSpacing: 2,
  },
  nopeText: {
    color: COLORS.danger,
  },
  skipText: {
    color: COLORS.skip,
  },
  content: {
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderTopWidth: 2,
    borderTopColor: COLORS.border,
  },
  mealName: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  emptyCard: {
    width: CARD_WIDTH,
    padding: SPACING.xxl,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: SPACING.md,
  },
  emptyText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  emptySubtext: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  actionsContainer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    paddingTop: SPACING.md,
  },
  doneButton: {
    alignSelf: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  doneButtonPressed: {
    backgroundColor: COLORS.surfaceElevated,
    transform: [{ scale: 0.96 }],
  },
  doneText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    fontFamily: 'Nunito_600SemiBold',
  },
  mainActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.lg,
    marginBottom: SPACING.md,
  },
  actionButton: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    ...SHADOWS.button,
  },
  actionButtonPressed: {
    transform: [{ scale: 0.9 }, { translateY: 2 }],
    ...SHADOWS.buttonPressed,
  },
  rejectButton: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.danger,
  },
  superButton: {
    backgroundColor: COLORS.accent,
    borderColor: '#D97706',
    width: 72,
    height: 72,
  },
  acceptButton: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.success,
  },
  actionIcon: {
    fontSize: 28,
  },
  hintsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: SPACING.lg,
  },
  hintText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  loadingCard: {
    backgroundColor: COLORS.surface,
    padding: SPACING.xxl,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    ...SHADOWS.card,
  },
  loadingEmoji: {
    fontSize: 64,
    marginBottom: SPACING.md,
  },
  loadingText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  errorEmoji: {
    fontSize: 64,
  },
  errorTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
  },
  errorText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
});
