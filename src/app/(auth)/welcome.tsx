import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button } from '../../components/Button';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../lib/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const SLIDES = [
  {
    emoji: '🍕',
    title: 'Never Argue About Dinner Again',
    description:
      "Swipe on meals together and find dishes you both love. No more \"I don't know, what do you want?\"",
  },
  {
    emoji: '💑',
    title: 'Swipe Together',
    description:
      "Both partners swipe on meal options. When you match, you've found your dinner!",
  },
  {
    emoji: '🎉',
    title: "It's a Match!",
    description:
      'Celebrate when you both swipe right on the same meal. Cooking (or ordering) just got easier.',
  },
];

function OnboardingSlide({
  emoji,
  title,
  description,
}: {
  emoji: string;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.slide}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.slideTitle}>{title}</Text>
      <Text style={styles.slideDescription}>{description}</Text>
    </View>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const slideIndex = Math.round(
      event.nativeEvent.contentOffset.x / SCREEN_WIDTH
    );
    setCurrentSlide(slideIndex);
  };

  const isLastSlide = currentSlide === SLIDES.length - 1;

  return (
    <SafeAreaView style={styles.container}>
      {/* Logo Area */}
      <View style={styles.logoArea}>
        <Text style={styles.logoEmoji}>🍽️</Text>
        <Text style={styles.logoText}>Munch Match</Text>
        <Text style={styles.tagline}>Finally agree on dinner</Text>
      </View>

      {/* Onboarding Slides */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {SLIDES.map((slide, index) => (
          <OnboardingSlide
            key={index}
            emoji={slide.emoji}
            title={slide.title}
            description={slide.description}
          />
        ))}
      </ScrollView>

      {/* Page Dots */}
      <View style={styles.dotsContainer}>
        {SLIDES.map((_, index) => (
          <View
            key={index}
            style={[styles.dot, currentSlide === index && styles.dotActive]}
          />
        ))}
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonsContainer}>
        {isLastSlide ? (
          <>
            <Button
              title="Get Started 🚀"
              onPress={() => router.push('/(auth)/signup')}
              variant="primary"
              size="large"
              fullWidth
            />
            <Button
              title="Already have an account? Log in"
              onPress={() => router.push('/(auth)/login')}
              variant="ghost"
              size="medium"
            />
          </>
        ) : (
          <Button
            title="Next"
            onPress={() => {
              scrollViewRef.current?.scrollTo({
                x: (currentSlide + 1) * SCREEN_WIDTH,
                animated: true,
              });
            }}
            variant="primary"
            size="large"
            fullWidth
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  logoArea: {
    alignItems: 'center',
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.md,
  },
  logoEmoji: {
    fontSize: 64,
    marginBottom: SPACING.sm,
  },
  logoText: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  tagline: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
  },
  slide: {
    width: SCREEN_WIDTH,
    paddingHorizontal: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 72,
    marginBottom: SPACING.lg,
  },
  slideTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  slideDescription: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.lg,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.skip,
  },
  dotActive: {
    backgroundColor: COLORS.primary,
    width: 24,
  },
  buttonsContainer: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
});
