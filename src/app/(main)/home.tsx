import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  Share,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  FadeInDown,
  FadeIn,
} from 'react-native-reanimated';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { Tag } from '../../components/Tag';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { useHousehold } from '../../hooks/useHousehold';
import { useSession } from '../../hooks/useSession';
import haptics from '../../lib/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Format relative time
function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  return `${Math.floor(diffDays / 30)} months ago`;
}

// Pulsing dot for online status
function PulsingDot({ isActive }: { isActive: boolean }) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (isActive) {
      scale.value = withRepeat(
        withSequence(
          withTiming(1.3, { duration: 500 }),
          withTiming(1, { duration: 500 })
        ),
        -1,
        true
      );
      opacity.value = withRepeat(
        withSequence(
          withTiming(0.5, { duration: 500 }),
          withTiming(1, { duration: 500 })
        ),
        -1,
        true
      );
    } else {
      scale.value = 1;
      opacity.value = 1;
    }
  }, [isActive, scale, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.statusDot,
        isActive ? styles.statusOnline : styles.statusOffline,
        animatedStyle,
      ]}
    />
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { 
    profile, 
    user, 
    household, 
    householdMembers,
    createHousehold,
    joinHousehold,
    refreshProfile,
  } = useAuth();
  
  const {
    partner,
    activeSession,
    isPartnerInSession,
    matchHistory,
    refreshHousehold,
    fetchMatchHistory,
  } = useHousehold();

  const { startSession } = useSession();
  
  // Household modal state
  const [showHouseholdModal, setShowHouseholdModal] = useState(false);
  const [householdMode, setHouseholdMode] = useState<'create' | 'join' | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [householdLoading, setHouseholdLoading] = useState(false);
  const [householdError, setHouseholdError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [startingSession, setStartingSession] = useState(false);

  const userName = profile?.name || 'Foodie';
  const hasPartner = !!partner;
  const canStartSession = household && householdMembers.length >= 2;

  // Refresh data
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      refreshProfile(),
      fetchMatchHistory(),
    ]);
    setRefreshing(false);
  }, [refreshProfile, fetchMatchHistory]);

  // Load initial data
  useEffect(() => {
    if (household?.id) {
      fetchMatchHistory();
    }
  }, [household?.id, fetchMatchHistory]);

  const handleStartSession = async () => {
    haptics.medium();
    
    if (!canStartSession) {
      // Show invite modal if no partner
      setShowHouseholdModal(true);
      return;
    }

    // Check if there's an active session to join
    if (activeSession) {
      router.push('/(main)/swipe');
      return;
    }

    setStartingSession(true);
    try {
      const session = await startSession();
      if (session) {
        router.push('/(main)/swipe');
      }
    } catch (err: any) {
      console.error('Failed to start session:', err);
      haptics.error();
    } finally {
      setStartingSession(false);
    }
  };

  const handleCreateHousehold = async () => {
    setHouseholdLoading(true);
    setHouseholdError(null);
    
    try {
      const newHousehold = await createHousehold();
      setCreatedCode(newHousehold.code);
      haptics.success();
    } catch (err: any) {
      const message = err.message || 'Failed to create household';
      if (message.includes('already belongs')) {
        setHouseholdError('You already have a household! Check your settings.');
      } else {
        setHouseholdError(message);
      }
      haptics.error();
    } finally {
      setHouseholdLoading(false);
    }
  };

  const handleJoinHousehold = async () => {
    if (!inviteCode.trim()) {
      setHouseholdError('Please enter an invite code');
      return;
    }
    
    setHouseholdLoading(true);
    setHouseholdError(null);
    
    try {
      await joinHousehold(inviteCode);
      haptics.success();
      setShowHouseholdModal(false);
      resetHouseholdModal();
    } catch (err: any) {
      const message = err.message || 'Failed to join household';
      if (message.includes('Invalid')) {
        setHouseholdError('Invalid invite code. Check spelling and try again.');
      } else if (message.includes('full')) {
        setHouseholdError('This household is already full (max 2 people).');
      } else if (message.includes('already belongs')) {
        setHouseholdError('You already belong to a household!');
      } else {
        setHouseholdError(message);
      }
      haptics.error();
    } finally {
      setHouseholdLoading(false);
    }
  };

  const handleShareCode = async () => {
    const code = createdCode || household?.code;
    if (!code) return;
    
    try {
      await Share.share({
        message: `Join me on Munch Match! 🍽️💕\n\nUse invite code: ${code}\n\nDownload the app and let's decide what to eat together!`,
      });
      haptics.light();
    } catch (err) {
      // User cancelled or error
    }
  };

  const resetHouseholdModal = () => {
    setHouseholdMode(null);
    setInviteCode('');
    setCreatedCode(null);
    setHouseholdError(null);
  };

  // Get CTA text based on state
  const getCtaText = () => {
    if (startingSession) return 'Starting...';
    if (activeSession && isPartnerInSession) return 'Join Session 🏃';
    if (activeSession) return 'Continue Swiping 👆';
    return 'Start Swiping 🍽️';
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Header Greeting */}
        <Animated.View 
          entering={FadeIn.delay(100)}
          style={styles.header}
        >
          <View>
            <Text style={styles.greeting}>Hey {userName}! 👋</Text>
            <Text style={styles.subGreeting}>
              {hasPartner ? "Ready to find tonight's meal?" : "Let's get you set up!"}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/(main)/settings');
            }}
            style={({ pressed }) => [
              styles.settingsButton,
              pressed && styles.settingsButtonPressed,
            ]}
            accessibilityLabel="Settings"
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </Pressable>
        </Animated.View>

        {/* Partner Status Card */}
        <Animated.View entering={FadeInDown.delay(200)}>
          <Card style={styles.partnerCard}>
            <View style={styles.partnerHeader}>
              <Text style={styles.partnerTitle}>Your Partner</Text>
              {hasPartner && (
                <View style={styles.partnerStatusBadge}>
                  <PulsingDot isActive={isPartnerInSession} />
                  <Text style={styles.partnerStatusText}>
                    {isPartnerInSession ? 'Swiping' : 'Online'}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.partnerContent}>
              {hasPartner ? (
                <View style={styles.partnerLinked}>
                  <View style={styles.partnerAvatars}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>
                        {userName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={[styles.avatar, styles.partnerAvatar]}>
                      <Text style={styles.avatarText}>
                        {partner.name?.charAt(0)?.toUpperCase() || '?'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.partnerInfo}>
                    <Text style={styles.partnerName}>{partner.name || 'Partner'}</Text>
                    <Text style={styles.partnerStatus}>
                      {isPartnerInSession 
                        ? '🔥 Currently swiping!' 
                        : '💑 Ready to swipe together!'}
                    </Text>
                  </View>
                </View>
              ) : household ? (
                <View style={styles.partnerPlaceholder}>
                  <Text style={styles.partnerEmoji}>⏳</Text>
                  <Text style={styles.partnerText}>Waiting for partner to join</Text>
                  <View style={styles.codeDisplay}>
                    <Text style={styles.codeLabel}>Share this code:</Text>
                    <Pressable 
                      onPress={handleShareCode}
                      style={({ pressed }) => [
                        styles.codeBox,
                        pressed && styles.codeBoxPressed,
                      ]}
                    >
                      <Text style={styles.codeText}>{household.code}</Text>
                      <Text style={styles.copyHint}>Tap to share</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.partnerPlaceholder}>
                  <Text style={styles.partnerEmoji}>💑</Text>
                  <Text style={styles.partnerText}>No partner linked yet</Text>
                  <Text style={styles.partnerHint}>
                    Link with your partner to start swiping on meals together!
                  </Text>
                  <Button
                    title="Link Partner"
                    onPress={() => setShowHouseholdModal(true)}
                    variant="outline"
                    size="medium"
                  />
                </View>
              )}
            </View>
          </Card>
        </Animated.View>

        {/* Active Session Banner */}
        {activeSession && isPartnerInSession && (
          <Animated.View entering={FadeInDown.delay(250)}>
            <Pressable 
              onPress={handleStartSession}
              style={({ pressed }) => [
                styles.activeBanner,
                pressed && styles.activeBannerPressed,
              ]}
            >
              <Text style={styles.activeBannerEmoji}>🔥</Text>
              <View style={styles.activeBannerContent}>
                <Text style={styles.activeBannerTitle}>
                  {partner?.name || 'Partner'} is swiping!
                </Text>
                <Text style={styles.activeBannerText}>
                  Jump in now to find a match together
                </Text>
              </View>
              <Text style={styles.activeBannerArrow}>→</Text>
            </Pressable>
          </Animated.View>
        )}

        {/* Start Session CTA */}
        <Animated.View entering={FadeInDown.delay(300)} style={styles.ctaContainer}>
          <Card style={styles.ctaCard}>
            <Text style={styles.ctaEmoji}>🍽️</Text>
            <Text style={styles.ctaTitle}>Ready to decide?</Text>
            <Text style={styles.ctaSubtitle}>
              {canStartSession 
                ? 'Start swiping on meals and find something you both love'
                : 'Link with your partner to start swiping together'}
            </Text>
            <Button
              title={getCtaText()}
              onPress={handleStartSession}
              size="large"
              fullWidth
              variant={canStartSession ? 'primary' : 'outline'}
              loading={startingSession}
              disabled={startingSession}
              style={styles.ctaButton}
            />
          </Card>
        </Animated.View>

        {/* Recent Matches */}
        <Animated.View entering={FadeInDown.delay(400)} style={styles.recentSection}>
          <Text style={styles.sectionTitle}>Recent Matches 🎉</Text>
          {matchHistory.length > 0 ? (
            <View style={styles.matchesList}>
              {matchHistory.map((match, index) => (
                <Animated.View
                  key={match.id}
                  entering={FadeInDown.delay(450 + index * 50)}
                >
                  <Card style={styles.matchCard}>
                    <View style={styles.matchImageContainer}>
                      {match.meal.photo_url ? (
                        <Image
                          source={{ uri: match.meal.photo_url }}
                          style={styles.matchImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <Text style={styles.matchEmoji}>🍽️</Text>
                      )}
                    </View>
                    <View style={styles.matchInfo}>
                      <Text style={styles.matchName} numberOfLines={1}>
                        {match.meal.name}
                      </Text>
                      <View style={styles.matchMeta}>
                        <Tag label={match.meal.cuisine} variant="cuisine" />
                        <Text style={styles.matchDate}>
                          {formatRelativeTime(match.matchedAt)}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.matchHeart}>❤️</Text>
                  </Card>
                </Animated.View>
              ))}
            </View>
          ) : (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🍳</Text>
              <Text style={styles.emptyTitle}>No matches yet!</Text>
              <Text style={styles.emptyText}>
                Start a session to find your first meal match together.
              </Text>
            </Card>
          )}
        </Animated.View>
      </ScrollView>

      {/* Household Modal */}
      <Modal
        visible={showHouseholdModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          setShowHouseholdModal(false);
          resetHouseholdModal();
        }}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => {
              setShowHouseholdModal(false);
              resetHouseholdModal();
            }}>
              <Text style={styles.modalCancel}>
                {createdCode ? 'Done' : 'Cancel'}
              </Text>
            </Pressable>
            <Text style={styles.modalTitle}>Link Partner</Text>
            <View style={{ width: 60 }} />
          </View>
          
          <ScrollView contentContainerStyle={styles.modalContent}>
            {!householdMode && !createdCode && (
              <>
                <Text style={styles.modalEmoji}>💑</Text>
                <Text style={styles.modalSubtitle}>
                  Connect with your partner to start deciding on meals together!
                </Text>
                
                {/* Create Option */}
                <Pressable 
                  onPress={() => {
                    haptics.light();
                    setHouseholdMode('create');
                  }}
                >
                  <Card style={styles.optionCard}>
                    <Text style={styles.optionEmoji}>🏠</Text>
                    <View style={styles.optionContent}>
                      <Text style={styles.optionTitle}>Create a Household</Text>
                      <Text style={styles.optionSubtitle}>
                        Get a code to share with your partner
                      </Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </Card>
                </Pressable>

                {/* Join Option */}
                <Pressable 
                  onPress={() => {
                    haptics.light();
                    setHouseholdMode('join');
                  }}
                >
                  <Card style={styles.optionCard}>
                    <Text style={styles.optionEmoji}>🔗</Text>
                    <View style={styles.optionContent}>
                      <Text style={styles.optionTitle}>Join a Household</Text>
                      <Text style={styles.optionSubtitle}>
                        Enter a code from your partner
                      </Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </Card>
                </Pressable>
              </>
            )}

            {/* Create Flow */}
            {householdMode === 'create' && !createdCode && (
              <Card style={styles.flowCard}>
                <Text style={styles.flowEmoji}>🏠</Text>
                <Text style={styles.flowTitle}>Create Your Household</Text>
                <Text style={styles.flowSubtitle}>
                  We'll generate a unique food-themed code you can share with your partner.
                </Text>
                
                {householdError && (
                  <View style={styles.errorContainer}>
                    <Text style={styles.errorEmoji}>⚠️</Text>
                    <Text style={styles.errorText}>{householdError}</Text>
                  </View>
                )}
                
                <Button
                  title="Generate Invite Code ✨"
                  onPress={handleCreateHousehold}
                  loading={householdLoading}
                  size="large"
                  fullWidth
                />
                
                <Pressable 
                  onPress={() => {
                    setHouseholdMode(null);
                    setHouseholdError(null);
                  }}
                  style={styles.backLink}
                >
                  <Text style={styles.backLinkText}>← Back</Text>
                </Pressable>
              </Card>
            )}

            {/* Show Created Code */}
            {createdCode && (
              <Card style={styles.codeCard}>
                <Text style={styles.codeTitle}>Your Invite Code 🎉</Text>
                <Text style={styles.codeSubtitle}>
                  Share this with your partner!
                </Text>
                
                <Pressable 
                  onPress={handleShareCode}
                  style={({ pressed }) => [
                    styles.codeBigBox,
                    pressed && styles.codeBigBoxPressed,
                  ]}
                >
                  <Text style={styles.codeBig}>{createdCode}</Text>
                  <Text style={styles.codeTapHint}>Tap to share</Text>
                </Pressable>
                
                <Button
                  title="Share Code 📤"
                  onPress={handleShareCode}
                  variant="primary"
                  size="large"
                  fullWidth
                  style={styles.shareButton}
                />
                
                <Text style={styles.codeHint}>
                  Your partner can enter this code in their app to join your household
                </Text>
              </Card>
            )}

            {/* Join Flow */}
            {householdMode === 'join' && (
              <Card style={styles.flowCard}>
                <Text style={styles.flowEmoji}>🔗</Text>
                <Text style={styles.flowTitle}>Join a Household</Text>
                <Text style={styles.flowSubtitle}>
                  Enter the food-themed code your partner shared with you.
                </Text>
                
                <Input
                  label="Invite Code"
                  placeholder="e.g., PIZZA-SPICY"
                  value={inviteCode}
                  onChangeText={(text) => {
                    setInviteCode(text.toUpperCase());
                    setHouseholdError(null);
                  }}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  error={householdError || undefined}
                />
                
                <Button
                  title="Join Household 🏠"
                  onPress={handleJoinHousehold}
                  loading={householdLoading}
                  disabled={!inviteCode.trim()}
                  size="large"
                  fullWidth
                />
                
                <Pressable 
                  onPress={() => {
                    setHouseholdMode(null);
                    setHouseholdError(null);
                    setInviteCode('');
                  }}
                  style={styles.backLink}
                >
                  <Text style={styles.backLinkText}>← Back</Text>
                </Pressable>
              </Card>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  greeting: {
    ...TYPOGRAPHY.h1,
    color: COLORS.text,
  },
  subGreeting: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  settingsButton: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  settingsButtonPressed: {
    backgroundColor: COLORS.surfaceElevated,
    transform: [{ scale: 0.95 }],
  },
  settingsIcon: {
    fontSize: 24,
  },
  partnerCard: {
    marginBottom: SPACING.lg,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  partnerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.surfaceElevated,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  partnerTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
  },
  partnerStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
  },
  statusOnline: {
    backgroundColor: COLORS.success,
  },
  statusOffline: {
    backgroundColor: COLORS.textMuted,
  },
  partnerStatusText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  partnerContent: {
    padding: SPACING.lg,
  },
  partnerLinked: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  partnerAvatars: {
    flexDirection: 'row',
    marginRight: SPACING.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: COLORS.surface,
  },
  partnerAvatar: {
    marginLeft: -16,
    backgroundColor: COLORS.secondary,
  },
  avatarText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.surface,
  },
  partnerInfo: {
    flex: 1,
  },
  partnerName: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.text,
  },
  partnerStatus: {
    ...TYPOGRAPHY.caption,
    color: COLORS.success,
    marginTop: SPACING.xs,
  },
  partnerPlaceholder: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  partnerEmoji: {
    fontSize: 48,
  },
  partnerText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  partnerHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  codeDisplay: {
    alignItems: 'center',
    marginVertical: SPACING.sm,
  },
  codeLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginBottom: SPACING.xs,
  },
  codeBox: {
    backgroundColor: COLORS.surfaceElevated,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  codeBoxPressed: {
    backgroundColor: COLORS.primarySoft,
    transform: [{ scale: 0.98 }],
  },
  codeText: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
    letterSpacing: 2,
  },
  copyHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },
  activeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primarySoft,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.lg,
    borderWidth: 2,
    borderColor: COLORS.primary,
    ...SHADOWS.card,
  },
  activeBannerPressed: {
    backgroundColor: COLORS.primary + '30',
    transform: [{ scale: 0.98 }],
  },
  activeBannerEmoji: {
    fontSize: 32,
    marginRight: SPACING.md,
  },
  activeBannerContent: {
    flex: 1,
  },
  activeBannerTitle: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.primaryDark,
  },
  activeBannerText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
  },
  activeBannerArrow: {
    fontSize: 24,
    color: COLORS.primary,
  },
  ctaContainer: {
    marginBottom: SPACING.lg,
  },
  ctaCard: {
    padding: SPACING.xl,
    alignItems: 'center',
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  ctaEmoji: {
    fontSize: 64,
    marginBottom: SPACING.md,
  },
  ctaTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  ctaSubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  ctaButton: {
    marginTop: SPACING.sm,
  },
  recentSection: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  matchesList: {
    gap: SPACING.sm,
  },
  matchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  matchImageContainer: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceElevated,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  matchImage: {
    width: '100%',
    height: '100%',
  },
  matchEmoji: {
    fontSize: 28,
  },
  matchInfo: {
    flex: 1,
  },
  matchName: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  matchMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  matchDate: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  matchHeart: {
    fontSize: 24,
    marginLeft: SPACING.sm,
  },
  emptyCard: {
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalCancel: {
    ...TYPOGRAPHY.body,
    color: COLORS.primary,
  },
  modalTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
  },
  modalContent: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  modalEmoji: {
    fontSize: 64,
    marginBottom: SPACING.md,
  },
  modalSubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    width: '100%',
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  optionEmoji: {
    fontSize: 32,
    marginRight: SPACING.md,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.text,
  },
  optionSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  chevron: {
    fontSize: 28,
    color: COLORS.textMuted,
  },
  flowCard: {
    padding: SPACING.lg,
    width: '100%',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  flowEmoji: {
    fontSize: 48,
    marginBottom: SPACING.md,
  },
  flowTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  flowSubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  backLink: {
    marginTop: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  backLinkText: {
    ...TYPOGRAPHY.body,
    color: COLORS.primary,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerSoft,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.md,
    width: '100%',
  },
  errorEmoji: {
    fontSize: 20,
    marginRight: SPACING.sm,
  },
  errorText: {
    ...TYPOGRAPHY.body,
    color: COLORS.danger,
    flex: 1,
  },
  codeCard: {
    padding: SPACING.xl,
    alignItems: 'center',
    width: '100%',
    borderWidth: 2,
    borderColor: COLORS.border,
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
  codeBigBox: {
    backgroundColor: COLORS.primarySoft,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xxl,
    borderRadius: RADIUS.xl,
    borderWidth: 3,
    borderColor: COLORS.primary,
    marginBottom: SPACING.lg,
    alignItems: 'center',
  },
  codeBigBoxPressed: {
    backgroundColor: COLORS.primary + '30',
    transform: [{ scale: 0.98 }],
  },
  codeBig: {
    ...TYPOGRAPHY.h1,
    fontSize: 28,
    color: COLORS.primary,
    letterSpacing: 3,
  },
  codeTapHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    marginTop: SPACING.xs,
  },
  shareButton: {
    marginBottom: SPACING.md,
  },
  codeHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});
