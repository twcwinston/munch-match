// Haptic feedback utility
// Uses expo-haptics when available, gracefully degrades to no-op

import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const isHapticsSupported = Platform.OS === 'ios' || Platform.OS === 'android';

export const haptics = {
  /**
   * Light feedback for subtle interactions (button hover, toggle)
   */
  light: async () => {
    if (isHapticsSupported) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {
        // Silently fail if haptics unavailable
      }
    }
  },

  /**
   * Medium feedback for confirmations (button press, selection)
   */
  medium: async () => {
    if (isHapticsSupported) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {
        // Silently fail
      }
    }
  },

  /**
   * Heavy feedback for significant actions (swipe confirm, match)
   */
  heavy: async () => {
    if (isHapticsSupported) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      } catch {
        // Silently fail
      }
    }
  },

  /**
   * Success feedback (match found!)
   */
  success: async () => {
    if (isHapticsSupported) {
      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {
        // Silently fail
      }
    }
  },

  /**
   * Warning feedback (something needs attention)
   */
  warning: async () => {
    if (isHapticsSupported) {
      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } catch {
        // Silently fail
      }
    }
  },

  /**
   * Error feedback (action failed)
   */
  error: async () => {
    if (isHapticsSupported) {
      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } catch {
        // Silently fail
      }
    }
  },

  /**
   * Selection changed (picker, segmented control)
   */
  selection: async () => {
    if (isHapticsSupported) {
      try {
        await Haptics.selectionAsync();
      } catch {
        // Silently fail
      }
    }
  },
};

export default haptics;
