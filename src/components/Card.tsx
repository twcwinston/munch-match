import React, { useRef } from 'react';
import { 
  View, 
  StyleSheet, 
  ViewStyle, 
  Pressable, 
  Animated,
} from 'react-native';
import { 
  COLORS, 
  SHADOWS, 
  RADIUS, 
  BORDERS,
  SPACING,
  ANIMATION,
} from '../lib/theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  elevated?: boolean;
  onPress?: () => void;
  disabled?: boolean;
}

export function Card({
  children,
  style,
  elevated = false,
  onPress,
  disabled = false,
}: CardProps) {
  const translateY = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (!onPress) return;
    // Soft lift animation
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: -4,
        useNativeDriver: true,
        speed: ANIMATION.spring.speed,
        bounciness: ANIMATION.spring.bounciness,
      }),
      Animated.spring(scale, {
        toValue: 0.98,
        useNativeDriver: true,
        speed: ANIMATION.spring.speed,
        bounciness: ANIMATION.spring.bounciness,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    if (!onPress) return;
    // Return to rest
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        speed: ANIMATION.spring.speed,
        bounciness: ANIMATION.spring.bounciness,
      }),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        speed: ANIMATION.spring.speed,
        bounciness: ANIMATION.spring.bounciness,
      }),
    ]).start();
  };

  const cardContent = (
    <View style={styles.innerBorder}>
      {children}
    </View>
  );

  if (onPress) {
    return (
      <Animated.View
        style={[
          { 
            transform: [
              { translateY },
              { scale },
            ] 
          },
        ]}
      >
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled}
          style={[
            styles.card,
            elevated ? SHADOWS.elevated : SHADOWS.card,
            disabled && styles.disabled,
            style,
          ]}
        >
          {cardContent}
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <View
      style={[
        styles.card,
        elevated ? SHADOWS.elevated : SHADOWS.card,
        style,
      ]}
    >
      {cardContent}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: BORDERS.medium,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  // Inner content wrapper for consistent padding
  innerBorder: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  disabled: {
    opacity: 0.6,
  },
});

export default Card;
