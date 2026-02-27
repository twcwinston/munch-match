import React, { useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ViewStyle, 
  Pressable,
  Animated,
} from 'react-native';
import { 
  COLORS, 
  TYPOGRAPHY, 
  SPACING, 
  RADIUS, 
  BORDERS,
  MIN_TOUCH_TARGET,
  ANIMATION,
} from '../lib/theme';
import haptics from '../lib/haptics';

type TagVariant = 'default' | 'cuisine' | 'dietary' | 'success' | 'warning' | 'selected';

interface TagProps {
  label: string;
  variant?: TagVariant;
  style?: ViewStyle;
  icon?: React.ReactNode;
  onPress?: () => void;
  selected?: boolean;
}

const VARIANT_STYLES = {
  default: {
    backgroundColor: COLORS.surface,
    textColor: COLORS.textSecondary,
    borderColor: COLORS.borderMedium,
  },
  cuisine: {
    backgroundColor: COLORS.primarySoft,
    textColor: COLORS.primaryDark,
    borderColor: COLORS.primaryLight,
  },
  dietary: {
    backgroundColor: COLORS.secondarySoft,
    textColor: COLORS.secondary,
    borderColor: COLORS.secondaryLight,
  },
  success: {
    backgroundColor: COLORS.successSoft,
    textColor: COLORS.success,
    borderColor: COLORS.success,
  },
  warning: {
    backgroundColor: COLORS.accentSoft,
    textColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  selected: {
    backgroundColor: COLORS.primarySoft,
    textColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
};

export function Tag({ 
  label, 
  variant = 'default', 
  style, 
  icon, 
  onPress,
  selected = false,
}: TagProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const activeVariant = selected ? 'selected' : variant;
  const variantStyle = VARIANT_STYLES[activeVariant];

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.95,
      useNativeDriver: true,
      speed: ANIMATION.spring.speed,
      bounciness: ANIMATION.spring.bounciness,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: ANIMATION.spring.speed,
      bounciness: ANIMATION.spring.bounciness,
    }).start();
  };

  const handlePress = () => {
    haptics.selection();
    onPress?.();
  };

  const content = (
    <>
      {icon && <View style={styles.icon}>{icon}</View>}
      <Text style={[styles.text, { color: variantStyle.textColor }]}>
        {label}
      </Text>
    </>
  );

  if (onPress) {
    return (
      <Animated.View style={{ transform: [{ scale }] }}>
        <Pressable
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={[
            styles.tag,
            {
              backgroundColor: variantStyle.backgroundColor,
              borderColor: variantStyle.borderColor,
            },
            selected && styles.tagSelected,
            style,
          ]}
        >
          {content}
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <View
      style={[
        styles.tag,
        {
          backgroundColor: variantStyle.backgroundColor,
          borderColor: variantStyle.borderColor,
        },
        style,
      ]}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    borderWidth: BORDERS.medium,
  },
  tagSelected: {
    borderWidth: BORDERS.thick,
  },
  icon: {
    marginRight: SPACING.xs,
  },
  text: {
    ...TYPOGRAPHY.body,
    fontFamily: 'Nunito_600SemiBold',
  },
});

export default Tag;
