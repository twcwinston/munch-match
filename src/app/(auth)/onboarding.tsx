import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Card } from '../../components/Card';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, BORDERS, SHADOWS, ANIMATION, MIN_TOUCH_TARGET } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { DIETARY_OPTIONS } from '../../lib/types';
import haptics from '../../lib/haptics';

type OnboardingStep = 'preferences' | 'household';

// Animated dietary tag component
function DietaryTag({ 
  option, 
  selected, 
  onPress 
}: { 
  option: typeof DIETARY_OPTIONS[number];
  selected: boolean;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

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

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <View
          style={[
            styles.dietTag,
            selected && styles.dietTagSelected,
          ]}
        >
          <Text
            style={[
              styles.dietTagText,
              selected && styles.dietTagTextSelected,
            ]}
          >
            {option.label}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

// Animated option card component
function OptionCard({
  emoji,
  title,
  subtitle,
  onPress,
}: {
  emoji: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 0.98,
        useNativeDriver: true,
        speed: ANIMATION.spring.speed,
        bounciness: ANIMATION.spring.bounciness,
      }),
      Animated.spring(translateY, {
        toValue: -2,
        useNativeDriver: true,
        speed: ANIMATION.spring.speed,
        bounciness: ANIMATION.spring.bounciness,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scale, {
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

  return (
    <Animated.View style={{ transform: [{ scale }, { translateY }] }}>
      <Pressable
        onPress={() => {
          haptics.medium();
          onPress();
        }}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <Card style={styles.optionCard}>
          <View style={styles.optionCardContent}>
            <Text style={styles.optionEmoji}>{emoji}</Text>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>{title}</Text>
              <Text style={styles.optionSubtitle}>{subtitle}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </View>
        </Card>
      </Pressable>
    </Animated.View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { profile, updateProfile, createHousehold, joinHousehold } = useAuth();
  const [step, setStep] = useState<OnboardingStep>('preferences');
  const [selectedDiets, setSelectedDiets] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Household step state
  const [householdMode, setHouseholdMode] = useState<'create' | 'join' | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const toggleDiet = (id: string) => {
    haptics.selection();
    if (id === 'none') {
      setSelectedDiets(['none']);
    } else {
      setSelectedDiets((prev) => {
        const filtered = prev.filter((d) => d !== 'none');
        if (filtered.includes(id)) {
          return filtered.filter((d) => d !== id);
        }
        return [...filtered, id];
      });
    }
  };

  const handleSavePreferences = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const prefs = selectedDiets.filter(d => d !== 'none');
      await updateProfile({ dietary_preferences: prefs });
      haptics.success();
      setStep('household');
    } catch (err: any) {
      setError(err.message || 'Failed to save preferences');
      haptics.error();
    } finally {
      setLoading(false);
    }
  };

  const handleCreateHousehold = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const household = await createHousehold();
      setCreatedCode(household.code);
      haptics.success();
    } catch (err: any) {
      setError(err.message || 'Failed to create household');
      haptics.error();
    } finally {
      setLoading(false);
    }
  };

  const handleJoinHousehold = async () => {
    if (!inviteCode.trim()) {
      setError('Please enter an invite code');
      haptics.warning();
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      await joinHousehold(inviteCode);
      haptics.success();
      router.replace('/(main)/home');
    } catch (err: any) {
      const message = err.message || 'Failed to join household';
      if (message.includes('Invalid')) {
        setError('Invalid invite code. Please check and try again.');
      } else if (message.includes('full')) {
        setError('This household is already full.');
      } else if (message.includes('already belongs')) {
        setError('You already belong to a household.');
      } else {
        setError(message);
      }
      haptics.error();
    } finally {
      setLoading(false);
    }
  };

  const handleSkipHousehold = () => {
    haptics.light();
    router.replace('/(main)/home');
  };

  const handleContinueAfterCreate = () => {
    haptics.medium();
    router.replace('/(main)/home');
  };

  // Dietary Preferences Step
  if (step === 'preferences') {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
        >
          {/* Progress Indicator */}
          <View style={styles.progress}>
            <View style={[styles.progressDot, styles.progressDotActive]} />
            <View style={styles.progressLine} />
            <View style={styles.progressDot} />
          </View>

          {/* Header */}
          <View style={styles.headerSection}>
            <Text style={styles.emoji}>🥗</Text>
            <Text style={styles.welcomeText}>
              Hey {profile?.name || 'there'}!
            </Text>
            <Text style={styles.sectionTitle}>Any dietary preferences?</Text>
            <Text style={styles.sectionSubtitle}>
              Select all that apply. We'll filter meals accordingly.
            </Text>
          </View>

          {/* Dietary Tags */}
          <Card style={styles.tagsCard}>
            <View style={styles.tagsCardContent}>
              <View style={styles.tagsContainer}>
                {DIETARY_OPTIONS.map((option) => (
                  <DietaryTag
                    key={option.id}
                    option={option}
                    selected={selectedDiets.includes(option.id)}
                    onPress={() => toggleDiet(option.id)}
                  />
                ))}
              </View>
            </View>
          </Card>

          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorIcon}>⚠️</Text>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
        </ScrollView>

        {/* Continue Button */}
        <View style={styles.footer}>
          <Button
            title="Continue"
            onPress={handleSavePreferences}
            loading={loading}
            size="large"
            fullWidth
          />
        </View>
      </SafeAreaView>
    );
  }

  // Household Step
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        {/* Progress Indicator */}
        <View style={styles.progress}>
          <View style={[styles.progressDot, styles.progressDotActive]} />
          <View style={[styles.progressLine, styles.progressLineActive]} />
          <View style={[styles.progressDot, styles.progressDotActive]} />
        </View>

        {/* Header */}
        <View style={styles.headerSection}>
          <Text style={styles.emoji}>💑</Text>
          <Text style={styles.sectionTitle}>Link Your Household</Text>
          <Text style={styles.sectionSubtitle}>
            Connect with your partner to start swiping on meals together!
          </Text>
        </View>

        {!householdMode && !createdCode && (
          <View style={styles.optionsContainer}>
            <OptionCard
              emoji="🏠"
              title="Create a Household"
              subtitle="Get a code to share with your partner"
              onPress={() => setHouseholdMode('create')}
            />
            <OptionCard
              emoji="🔗"
              title="Join a Household"
              subtitle="Enter a code from your partner"
              onPress={() => setHouseholdMode('join')}
            />
          </View>
        )}

        {/* Create Household Flow */}
        {householdMode === 'create' && !createdCode && (
          <Card style={styles.flowCard}>
            <View style={styles.flowCardContent}>
              <Text style={styles.flowTitle}>Create Your Household</Text>
              <Text style={styles.flowSubtitle}>
                We'll generate a unique code you can share with your partner.
              </Text>
              
              {error && (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorIcon}>⚠️</Text>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}
              
              <Button
                title="🎲 Generate Invite Code"
                onPress={handleCreateHousehold}
                loading={loading}
                size="large"
                fullWidth
              />
              
              <Pressable 
                onPress={() => {
                  haptics.light();
                  setHouseholdMode(null);
                  setError(null);
                }}
                style={styles.backLink}
              >
                <Text style={styles.backLinkText}>← Back</Text>
              </Pressable>
            </View>
          </Card>
        )}

        {/* Show Created Code */}
        {createdCode && (
          <Card style={styles.codeCard}>
            <View style={styles.codeCardContent}>
              <Text style={styles.codeTitle}>Your Invite Code 🎉</Text>
              <Text style={styles.codeSubtitle}>
                Share this code with your partner so they can join!
              </Text>
              
              <View style={styles.codeBox}>
                <Text style={styles.code}>{createdCode}</Text>
              </View>
              
              <Text style={styles.codeHint}>
                💡 The code looks like: PIZZA-SPICY
              </Text>
              
              <Button
                title="Continue to App"
                onPress={handleContinueAfterCreate}
                size="large"
                fullWidth
                style={styles.codeButton}
              />
            </View>
          </Card>
        )}

        {/* Join Household Flow */}
        {householdMode === 'join' && (
          <Card style={styles.flowCard}>
            <View style={styles.flowCardContent}>
              <Text style={styles.flowTitle}>Join a Household</Text>
              <Text style={styles.flowSubtitle}>
                Enter the code your partner shared with you.
              </Text>
              
              <Input
                label="Invite Code"
                placeholder="e.g., PIZZA-SPICY"
                value={inviteCode}
                onChangeText={(text) => {
                  setInviteCode(text.toUpperCase());
                  setError(null);
                }}
                autoCapitalize="characters"
                autoCorrect={false}
                error={error || undefined}
              />
              
              <Button
                title="Join Household"
                onPress={handleJoinHousehold}
                loading={loading}
                disabled={!inviteCode.trim()}
                size="large"
                fullWidth
              />
              
              <Pressable 
                onPress={() => {
                  haptics.light();
                  setHouseholdMode(null);
                  setError(null);
                  setInviteCode('');
                }}
                style={styles.backLink}
              >
                <Text style={styles.backLinkText}>← Back</Text>
              </Pressable>
            </View>
          </Card>
        )}
      </ScrollView>

      {/* Skip Button */}
      {!createdCode && (
        <View style={styles.footer}>
          <Button
            title="Skip for now"
            onPress={handleSkipHousehold}
            variant="ghost"
            size="medium"
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SPACING.lg,
  },
  progressDot: {
    width: 14,
    height: 14,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
    borderWidth: BORDERS.medium,
    borderColor: COLORS.borderMedium,
  },
  progressDotActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  progressLine: {
    width: 48,
    height: 4,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.sm,
    borderRadius: RADIUS.full,
  },
  progressLineActive: {
    backgroundColor: COLORS.primary,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  emoji: {
    fontSize: 56,
    marginBottom: SPACING.sm,
  },
  welcomeText: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h1,
    color: COLORS.text,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  sectionSubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: SPACING.md,
  },
  tagsCard: {
    marginBottom: SPACING.lg,
  },
  tagsCardContent: {
    padding: SPACING.lg,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  dietTag: {
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: BORDERS.medium,
    borderColor: COLORS.borderMedium,
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  dietTagSelected: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
    borderWidth: BORDERS.thick,
  },
  dietTagText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  dietTagTextSelected: {
    color: COLORS.primary,
    fontFamily: 'Nunito_700Bold',
  },
  footer: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.md,
  },
  errorIcon: {
    fontSize: 16,
    marginRight: SPACING.sm,
  },
  errorText: {
    ...TYPOGRAPHY.body,
    color: COLORS.danger,
    flex: 1,
  },
  optionsContainer: {
    gap: SPACING.md,
  },
  optionCard: {
    marginBottom: 0,
  },
  optionCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  optionEmoji: {
    fontSize: 36,
    marginRight: SPACING.md,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  optionSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  chevron: {
    fontSize: 28,
    color: COLORS.textMuted,
    fontWeight: '300',
  },
  flowCard: {
    marginBottom: SPACING.lg,
  },
  flowCardContent: {
    padding: SPACING.lg,
  },
  flowTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  flowSubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  backLink: {
    marginTop: SPACING.lg,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  backLinkText: {
    ...TYPOGRAPHY.body,
    color: COLORS.primary,
  },
  codeCard: {
    backgroundColor: COLORS.surfaceElevated,
  },
  codeCardContent: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  codeTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  codeSubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  codeBox: {
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    borderRadius: RADIUS.xl,
    borderWidth: BORDERS.thick,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  code: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primary,
    letterSpacing: 2,
  },
  codeHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginBottom: SPACING.lg,
  },
  codeButton: {
    marginTop: SPACING.sm,
  },
});
