import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Dimensions,
} from 'react-native';
import { Card } from './Card';
import { Tag } from './Tag';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../lib/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - SPACING.lg * 2;
const CARD_HEIGHT = CARD_WIDTH * 1.3;

interface Meal {
  id: string;
  name: string;
  cuisine: string;
  tags: string[];
  image: string;
}

interface SwipeCardProps {
  meal: Meal;
  onSwipe?: (direction: 'left' | 'right' | 'super') => void;
}

export function SwipeCard({ meal, onSwipe }: SwipeCardProps) {
  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        {/* Image */}
        <View style={styles.imageContainer}>
          {meal.image ? (
            <Image
              source={{ uri: meal.image }}
              style={styles.image}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={styles.placeholderEmoji}>🍽️</Text>
            </View>
          )}
          
          {/* Cuisine badge overlay */}
          <View style={styles.cuisineBadge}>
            <Tag label={meal.cuisine} variant="cuisine" />
          </View>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={styles.name}>{meal.name}</Text>
          
          {/* Tags */}
          <View style={styles.tagsContainer}>
            {meal.tags.map((tag, index) => (
              <Tag key={index} label={tag} variant="default" />
            ))}
          </View>
        </View>

        {/* Swipe Hints (visual indicators) */}
        <View style={styles.swipeHints}>
          <View style={[styles.swipeHint, styles.swipeHintLeft]}>
            <Text style={styles.swipeHintText}>NOPE</Text>
          </View>
          <View style={[styles.swipeHint, styles.swipeHintRight]}>
            <Text style={[styles.swipeHintText, styles.swipeHintTextRight]}>YUM!</Text>
          </View>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  },
  card: {
    flex: 1,
    overflow: 'hidden',
    ...SHADOWS.elevated,
  },
  imageContainer: {
    flex: 1,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderEmoji: {
    fontSize: 80,
  },
  cuisineBadge: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
  },
  content: {
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
  },
  name: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  swipeHints: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: 'none',
  },
  swipeHint: {
    position: 'absolute',
    top: SPACING.xl,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.sm,
    borderWidth: 3,
    opacity: 0, // Hidden by default, would animate on swipe
  },
  swipeHintLeft: {
    right: SPACING.lg,
    borderColor: COLORS.danger,
    transform: [{ rotate: '15deg' }],
  },
  swipeHintRight: {
    left: SPACING.lg,
    borderColor: COLORS.success,
    transform: [{ rotate: '-15deg' }],
  },
  swipeHintText: {
    ...TYPOGRAPHY.h2,
    color: COLORS.danger,
    fontWeight: '800',
  },
  swipeHintTextRight: {
    color: COLORS.success,
  },
});

export default SwipeCard;
