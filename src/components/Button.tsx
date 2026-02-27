import React, { useRef } from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  Animated,
  View,
} from 'react-native';
import {
  COLORS,
  TYPOGRAPHY,
  RADIUS,
  SPACING,
  SHADOWS,
  BUTTON_HEIGHTS,
  MIN_TOUCH_TARGET,
  BORDERS,
  ANIMATION,
} from '../lib/theme';
import haptics from '../lib/haptics';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
type ButtonSize = 'small' | 'medium' | 'large';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  accessibilityLabel?: string;
}

const VARIANT_STYLES: Record<ButtonVariant, {
  bg: string;
  bgPressed: string;
  text: string;
  border: string;
  borderPressed: string;
  shadowColor: string;
}> = {
  primary: {
    bg: COLORS.primary,
    bgPressed: COLORS.primaryDark,
    text: COLORS.surface,
    border: COLORS.primaryDark,
    borderPressed: '#7F1D42',
    shadowColor: COLORS.primaryDark,
  },
  secondary: {
    bg: COLORS.secondary,
    bgPressed: '#0B7A6E',
    text: COLORS.surface,
    border: '#0B7A6E',
    borderPressed: '#065F57',
    shadowColor: '#065F57',
  },
  outline: {
    bg: COLORS.surface,
    bgPressed: COLORS.primarySoft,
    text: COLORS.primary,
    border: COLORS.primary,
    borderPressed: COLORS.primaryDark,
    shadowColor: COLORS.borderMedium,
  },
  danger: {
    bg: COLORS.danger,
    bgPressed: '#DC2626',
    text: COLORS.surface,
    border: '#B91C1C',
    borderPressed: '#991B1B',
    shadowColor: '#991B1B',
  },
  ghost: {
    bg: 'transparent',
    bgPressed: COLORS.surfaceElevated,
    text: COLORS.primary,
    border: 'transparent',
    borderPressed: 'transparent',
    shadowColor: 'transparent',
  },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  style,
  textStyle,
  icon,
  fullWidth = false,
  accessibilityLabel,
}: ButtonProps) {
  const scaleValue = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const variantStyle = VARIANT_STYLES[variant];
  const height = BUTTON_HEIGHTS[size];

  const handlePressIn = () => {
    // Soft press animation - scale down and move slightly
    Animated.parallel([
      Animated.spring(scaleValue, {
        toValue: 0.96,
        useNativeDriver: true,
        speed: ANIMATION.spring.speed,
        bounciness: ANIMATION.spring.bounciness,
      }),
      Animated.spring(translateY, {
        toValue: 2,
        useNativeDriver: true,
        speed: ANIMATION.spring.speed,
        bounciness: ANIMATION.spring.bounciness,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    // Bounce back with soft spring
    Animated.parallel([
      Animated.spring(scaleValue, {
        toValue: 1,
        useNativeDriver: true,
        speed: ANIMATION.spring.speed,
        bounciness: ANIMATION.spring.bounciness,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        speed: ANIMATION.spring.speed,
        bounciness: ANIMATION.spring.bounciness,
      }),
    ]).start();
  };

  const handlePress = () => {
    haptics.medium();
    onPress();
  };

  const isOutlineOrGhost = variant === 'ghost' || variant === 'outline';

  return (
    <Animated.View
      style={[
        { 
          transform: [
            { scale: scaleValue },
            { translateY: translateY },
          ] 
        },
        fullWidth && styles.fullWidth,
      ]}
    >
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        accessibilityLabel={accessibilityLabel || title}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          styles.base,
          {
            height: Math.max(height, MIN_TOUCH_TARGET),
            backgroundColor: pressed ? variantStyle.bgPressed : variantStyle.bg,
            borderColor: pressed ? variantStyle.borderPressed : variantStyle.border,
            borderWidth: isOutlineOrGhost && variant === 'ghost' ? 0 : BORDERS.thick,
          },
          // Claymorphism shadow (not for ghost)
          !isOutlineOrGhost && {
            ...SHADOWS.button,
            shadowColor: variantStyle.shadowColor,
          },
          pressed && !isOutlineOrGhost && {
            ...SHADOWS.buttonPressed,
            shadowColor: variantStyle.shadowColor,
          },
          disabled && styles.disabled,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            color={variantStyle.text}
            size="small"
          />
        ) : (
          <View style={styles.content}>
            {icon && <View style={styles.iconWrapper}>{icon}</View>}
            <Text
              style={[
                styles.text,
                TYPOGRAPHY.button,
                { color: disabled ? COLORS.textMuted : variantStyle.text },
                size === 'small' && styles.textSmall,
                size === 'large' && styles.textLarge,
                textStyle,
              ]}
            >
              {title}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    minWidth: MIN_TOUCH_TARGET,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  iconWrapper: {
    marginRight: SPACING.xs,
  },
  disabled: {
    opacity: 0.5,
  },
  fullWidth: {
    width: '100%',
  },
  text: {
    textAlign: 'center',
  },
  textSmall: {
    fontSize: 14,
  },
  textLarge: {
    fontSize: 18,
  },
});

export default Button;
