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
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS, BORDERS, ANIMATION } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import haptics from '../../lib/haptics';

export default function SignupScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Animation for link press
  const linkScale = useRef(new Animated.Value(1)).current;

  const handleSignup = async () => {
    setError(null);

    if (!displayName.trim()) {
      setError('Please enter your name');
      haptics.warning();
      return;
    }

    if (!email || !password || !confirmPassword) {
      setError('Please fill in all fields');
      haptics.warning();
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      haptics.warning();
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      haptics.warning();
      return;
    }

    setLoading(true);
    try {
      await signUp(email, password, displayName.trim());
      haptics.success();
      router.replace('/(auth)/onboarding');
    } catch (err: any) {
      const message = err.message || 'Signup failed. Please try again.';
      if (message.includes('already registered')) {
        setError('This email is already registered. Try logging in instead.');
      } else if (message.includes('valid email')) {
        setError('Please enter a valid email address');
      } else {
        setError(message);
      }
      haptics.error();
    } finally {
      setLoading(false);
    }
  };

  const handleLinkPressIn = () => {
    Animated.spring(linkScale, {
      toValue: 0.95,
      useNativeDriver: true,
      speed: ANIMATION.spring.speed,
      bounciness: ANIMATION.spring.bounciness,
    }).start();
  };

  const handleLinkPressOut = () => {
    Animated.spring(linkScale, {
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
            <Text style={styles.emoji}>✨</Text>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>
              Join Munch Match and never argue about dinner again!
            </Text>
          </View>

          {/* Form Card */}
          <Card style={styles.formCard}>
            <View style={styles.formContent}>
              <Input
                label="Your Name"
                placeholder="What should we call you?"
                value={displayName}
                onChangeText={(text) => {
                  setDisplayName(text);
                  setError(null);
                }}
                autoCapitalize="words"
                autoComplete="name"
              />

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
                placeholder="At least 6 characters"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setError(null);
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                rightIcon={
                  <Text style={styles.eyeIcon}>{showPassword ? '👁️' : '👁️‍🗨️'}</Text>
                }
                onRightIconPress={() => {
                  haptics.selection();
                  setShowPassword(!showPassword);
                }}
              />

              <Input
                label="Confirm Password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  setError(null);
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                error={error || undefined}
              />

              {/* Submit Button */}
              <View style={styles.buttonContainer}>
                <Button
                  title="Create Account"
                  onPress={handleSignup}
                  loading={loading}
                  size="large"
                  fullWidth
                />
              </View>
            </View>
          </Card>

          {/* Login Link */}
          <Animated.View style={[styles.linkContainer, { transform: [{ scale: linkScale }] }]}>
            <Text style={styles.linkText}>Already have an account? </Text>
            <Pressable 
              onPress={() => {
                haptics.light();
                router.push('/(auth)/login');
              }}
              onPressIn={handleLinkPressIn}
              onPressOut={handleLinkPressOut}
            >
              <Text style={styles.link}>Log in</Text>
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
  buttonContainer: {
    marginTop: SPACING.md,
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
