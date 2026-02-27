import React, { useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Pressable, 
  ViewStyle,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { 
  COLORS, 
  TYPOGRAPHY, 
  SPACING, 
  RADIUS, 
  MIN_TOUCH_TARGET,
  SHADOWS,
  BORDERS,
  ANIMATION,
} from '../lib/theme';
import haptics from '../lib/haptics';

interface HeaderProps {
  title?: string;
  showBack?: boolean;
  rightAction?: React.ReactNode;
  style?: ViewStyle;
  transparent?: boolean;
}

export function Header({
  title,
  showBack = false,
  rightAction,
  style,
  transparent = false,
}: HeaderProps) {
  const router = useRouter();
  const backScale = useRef(new Animated.Value(1)).current;

  const handleBackPressIn = () => {
    Animated.spring(backScale, {
      toValue: 0.9,
      useNativeDriver: true,
      speed: ANIMATION.spring.speed,
      bounciness: ANIMATION.spring.bounciness,
    }).start();
  };

  const handleBackPressOut = () => {
    Animated.spring(backScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: ANIMATION.spring.speed,
      bounciness: ANIMATION.spring.bounciness,
    }).start();
  };

  const handleBack = () => {
    haptics.light();
    router.back();
  };

  return (
    <View
      style={[
        styles.container,
        transparent && styles.transparent,
        style,
      ]}
    >
      <View style={styles.left}>
        {showBack && (
          <Animated.View style={{ transform: [{ scale: backScale }] }}>
            <Pressable
              onPress={handleBack}
              onPressIn={handleBackPressIn}
              onPressOut={handleBackPressOut}
              style={styles.backButton}
              accessibilityLabel="Go back"
              accessibilityRole="button"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.backIcon}>←</Text>
            </Pressable>
          </Animated.View>
        )}
      </View>

      <View style={styles.center}>
        {title && <Text style={styles.title}>{title}</Text>}
      </View>

      <View style={styles.right}>
        {rightAction}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 60,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.background,
  },
  transparent: {
    backgroundColor: 'transparent',
  },
  left: {
    flex: 1,
    alignItems: 'flex-start',
  },
  center: {
    flex: 2,
    alignItems: 'center',
  },
  right: {
    flex: 1,
    alignItems: 'flex-end',
  },
  backButton: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: BORDERS.medium,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  backIcon: {
    fontSize: 22,
    color: COLORS.text,
    fontWeight: '600',
  },
  title: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
  },
});

export default Header;
