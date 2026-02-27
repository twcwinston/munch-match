import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Header } from '../../components/Header';
import { Card } from '../../components/Card';
import { COLORS, TYPOGRAPHY, SPACING, ANIMATION } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import haptics from '../../lib/haptics';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Animation refs
  const linkScale = useRef(new Animated.Value(1)).current;
  const forgotScale = useRef(new Animated.Value(1)).current;

  const handleLogin = async () => {
    setError(null);

    if (!email.trim()) {
      setError('Please enter your email');
      haptics.warning();
      return;
    }

    if (!password) {
      setError('Please enter your password');
      haptics.warning();
      return;
    }

    setLoading(true);
    try {
      await signIn(email.trim(), password);
      haptics.success();
      // Router will auto-redirect via auth state change
    } catch (err: any) {
      const message = err.message || 'Login failed. Please try again.';
      if (message.includes('Invalid login credentials')) {
        setError('Invalid email or password. Please try again.');
      } else if (message.includes('Email not confirmed')) {
        setError('Please verify your email before logging in.');
      } else if (message.includes('rate limit')) {
        setError('Too many attempts. Please wait a moment and try again.');
      } else {
        setError(message);
      }
      haptics.error();
    } finally {
      setLoading(false);
    }
  };

  const animatePressIn = (animValue: Animated.Value) => {
    Animated.spring(animValue, {
      toValue: 0.95,
      useNativeDriver: true,
      speed: ANIMATION.spring.speed,
      bounciness: ANIMATION.spring.bounciness,
    }).start();
  };

  const animatePressOut = (animValue: Animated.Value) => {
    Animated.spring(animValue, {
      toValue: 1,
      useNativeDriver: true,
      speed: ANIMATION.spring.speed,
      bounciness: ANIMATION.spring.bounciness,
    }).start();
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header showBack />
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          overScrollMode="never"
        >
          {/* Header */}
          <View style={styles.headerSection}>
            <Text style={styles.emoji}>👋</Text>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>
              Log in to continue deciding dinner together
            </Text>
          </View>

          {/* Form Card */}
          <Card style={styles.formCard}>
            <View style={styles.formContent}>
              <Input
                label="Email"
                placeholder="you@example.com"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setError(null);
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
              />

              <Input
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setError(null);
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                error={error || undefined}
                rightIcon={
                  <Text style={styles.eyeIcon}>{showPassword ? '👁️' : '👁️‍🗨️'}</Text>
                }
                onRightIconPress={() => {
                  haptics.selection();
                  setShowPassword(!showPassword);
                }}
              />

              {/* Forgot Password */}
              <Animated.View style={{ transform: [{ scale: forgotScale }] }}>
                <Pressable 
                  style={styles.forgotContainer}
                  onPressIn={() => animatePressIn(forgotScale)}
                  onPressOut={() => animatePressOut(forgotScale)}
                >
                  <Text style={styles.forgotText}>🔑 Forgot password?</Text>
                </Pressable>
              </Animated.View>

              {/* Submit Button */}
              <View style={styles.buttonContainer}>
                <Button
                  title="Log In"
                  onPress={handleLogin}
                  loading={loading}
                  size="large"
                  fullWidth
                />
              </View>
            </View>
          </Card>

          {/* Signup Link */}
          <Animated.View style={[styles.linkContainer, { transform: [{ scale: linkScale }] }]}>
            <Text style={styles.linkText}>Don't have an account? </Text>
            <Pressable 
              onPress={() => {
                haptics.light();
                router.push('/(auth)/signup');
              }}
              onPressIn={() => animatePressIn(linkScale)}
              onPressOut={() => animatePressOut(linkScale)}
            >
              <Text style={styles.link}>Sign up</Text>
            </Pressable>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  headerSection: {
    alignItems: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
  emoji: {
    fontSize: 56,
    marginBottom: SPACING.sm,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.text,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: SPACING.lg,
  },
  formCard: {
    marginBottom: SPACING.lg,
  },
  formContent: {
    padding: SPACING.lg,
  },
  eyeIcon: {
    fontSize: 20,
  },
  forgotContainer: {
    alignItems: 'flex-end',
    marginBottom: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  forgotText: {
    ...TYPOGRAPHY.body,
    color: COLORS.primary,
  },
  buttonContainer: {
    marginTop: SPACING.sm,
  },
  linkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  linkText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  link: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.primary,
  },
});
