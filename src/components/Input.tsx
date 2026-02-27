import React, { useState, useRef } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  ViewStyle,
  TextInputProps,
  Pressable,
  Animated,
} from 'react-native';
import { 
  COLORS, 
  TYPOGRAPHY, 
  SPACING, 
  RADIUS, 
  INPUT_HEIGHT,
  BORDERS,
  SHADOWS,
  ANIMATION,
  MIN_TOUCH_TARGET,
} from '../lib/theme';

interface InputProps extends TextInputProps {
  label: string; // Required — no placeholder-only inputs
  error?: string;
  hint?: string;
  containerStyle?: ViewStyle;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRightIconPress?: () => void;
}

export function Input({
  label,
  error,
  hint,
  containerStyle,
  leftIcon,
  rightIcon,
  onRightIconPress,
  style,
  ...props
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const focusAnim = useRef(new Animated.Value(0)).current;

  const handleFocus = () => {
    setIsFocused(true);
    Animated.spring(focusAnim, {
      toValue: 1,
      useNativeDriver: false,
      speed: ANIMATION.spring.speed,
      bounciness: ANIMATION.spring.bounciness,
    }).start();
  };

  const handleBlur = () => {
    setIsFocused(false);
    Animated.spring(focusAnim, {
      toValue: 0,
      useNativeDriver: false,
      speed: ANIMATION.spring.speed,
      bounciness: ANIMATION.spring.bounciness,
    }).start();
  };

  const getBorderColor = () => {
    if (error) return COLORS.danger;
    if (isFocused) return COLORS.borderFocus;
    return COLORS.borderMedium;
  };

  const getBackgroundColor = () => {
    if (error) return COLORS.dangerSoft;
    return COLORS.surface;
  };

  // Animated border width for focus effect
  const animatedBorderWidth = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [BORDERS.medium, BORDERS.thick],
  });

  return (
    <View style={[styles.container, containerStyle]}>
      {/* Label is required */}
      <Text style={[styles.label, error && styles.labelError]}>
        {label}
      </Text>
      
      <Animated.View
        style={[
          styles.inputWrapper,
          { 
            borderColor: getBorderColor(),
            backgroundColor: getBackgroundColor(),
            borderWidth: animatedBorderWidth,
          },
          isFocused && styles.inputWrapperFocused,
        ]}
      >
        {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}
        
        <TextInput
          style={[
            styles.input,
            leftIcon ? styles.inputWithLeftIcon : null,
            rightIcon ? styles.inputWithRightIcon : null,
            style,
          ]}
          placeholderTextColor={COLORS.textMuted}
          onFocus={handleFocus}
          onBlur={handleBlur}
          selectionColor={COLORS.primary}
          {...props}
        />
        
        {rightIcon && (
          <Pressable
            onPress={onRightIconPress}
            style={styles.rightIcon}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
          >
            {rightIcon}
          </Pressable>
        )}
      </Animated.View>
      
      {/* Error state with icon + text */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.error}>{error}</Text>
        </View>
      )}
      
      {/* Hint text */}
      {hint && !error && (
        <View style={styles.hintContainer}>
          <Text style={styles.hintIcon}>💡</Text>
          <Text style={styles.hint}>{hint}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  label: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  labelError: {
    color: COLORS.danger,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: INPUT_HEIGHT,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    // Claymorphism shadow
    ...SHADOWS.card,
  },
  inputWrapperFocused: {
    // Focus glow effect
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  input: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    ...TYPOGRAPHY.body,
    color: COLORS.text,
    padding: 0,
    paddingVertical: SPACING.sm,
  },
  inputWithLeftIcon: {
    marginLeft: SPACING.sm,
  },
  inputWithRightIcon: {
    marginRight: SPACING.sm,
  },
  leftIcon: {
    marginRight: SPACING.xs,
    minWidth: 24,
    minHeight: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightIcon: {
    marginLeft: SPACING.xs,
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Error state with icon
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
    marginLeft: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: RADIUS.sm,
  },
  errorIcon: {
    fontSize: 14,
    marginRight: SPACING.xs,
  },
  error: {
    ...TYPOGRAPHY.caption,
    color: COLORS.danger,
    flex: 1,
  },
  // Hint with icon
  hintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  hintIcon: {
    fontSize: 12,
    marginRight: SPACING.xs,
  },
  hint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    flex: 1,
  },
});

export default Input;
