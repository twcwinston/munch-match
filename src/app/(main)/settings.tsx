import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  Modal,
  Alert,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Header } from '../../components/Header';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS, BORDERS, ANIMATION, MIN_TOUCH_TARGET } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { DIETARY_OPTIONS } from '../../lib/types';
import haptics from '../../lib/haptics';

interface SettingRowProps {
  icon: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  danger?: boolean;
}

function SettingRow({ icon, title, subtitle, onPress, rightElement, danger }: SettingRowProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (!onPress) return;
    Animated.spring(scale, {
      toValue: 0.98,
      useNativeDriver: true,
      speed: ANIMATION.spring.speed,
      bounciness: ANIMATION.spring.bounciness,
    }).start();
  };

  const handlePressOut = () => {
    if (!onPress) return;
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
        onPress={() => {
          if (onPress) {
            haptics.light();
            onPress();
          }
        }}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={({ pressed }) => [
          styles.settingRow,
          pressed && onPress && styles.settingRowPressed,
        ]}
        disabled={!onPress && !rightElement}
      >
        <Text style={styles.settingIcon}>{icon}</Text>
        <View style={styles.settingInfo}>
          <Text style={[styles.settingTitle, danger && styles.settingTitleDanger]}>
            {title}
          </Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
        {rightElement || (onPress && <Text style={styles.chevron}>›</Text>)}
      </Pressable>
    </Animated.View>
  );
}

// Animated dietary tag for modal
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

export default function SettingsScreen() {
  const router = useRouter();
  const { 
    signOut, 
    profile, 
    user, 
    household, 
    householdMembers, 
    updateProfile,
    leaveHousehold,
    createHousehold,
    joinHousehold,
  } = useAuth();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  
  // Modal states
  const [showDietaryModal, setShowDietaryModal] = useState(false);
  const [showHouseholdModal, setShowHouseholdModal] = useState(false);
  const [selectedDiets, setSelectedDiets] = useState<string[]>(
    profile?.dietary_preferences || []
  );
  const [savingDiets, setSavingDiets] = useState(false);
  
  // Household modal state
  const [householdMode, setHouseholdMode] = useState<'create' | 'join' | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [householdLoading, setHouseholdLoading] = useState(false);
  const [householdError, setHouseholdError] = useState<string | null>(null);

  const handleSignOut = async () => {
    haptics.warning();
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/(auth)/welcome');
          },
        },
      ]
    );
  };

  const handleLeaveHousehold = async () => {
    haptics.warning();
    Alert.alert(
      'Leave Household',
      'Are you sure you want to leave this household? You can always rejoin with the invite code.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaveHousehold();
              haptics.success();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to leave household');
            }
          },
        },
      ]
    );
  };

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

  const saveDietaryPreferences = async () => {
    setSavingDiets(true);
    try {
      const prefs = selectedDiets.filter(d => d !== 'none');
      await updateProfile({ dietary_preferences: prefs });
      haptics.success();
      setShowDietaryModal(false);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save preferences');
      haptics.error();
    } finally {
      setSavingDiets(false);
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
      setHouseholdError(err.message || 'Failed to create household');
      haptics.error();
    } finally {
      setHouseholdLoading(false);
    }
  };

  const handleJoinHousehold = async () => {
    if (!inviteCode.trim()) {
      setHouseholdError('Please enter an invite code');
      haptics.warning();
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
        setHouseholdError('Invalid invite code. Please check and try again.');
      } else if (message.includes('full')) {
        setHouseholdError('This household is already full.');
      } else {
        setHouseholdError(message);
      }
      haptics.error();
    } finally {
      setHouseholdLoading(false);
    }
  };

  const resetHouseholdModal = () => {
    setHouseholdMode(null);
    setInviteCode('');
    setCreatedCode(null);
    setHouseholdError(null);
  };

  const getDietaryLabel = () => {
    const prefs = profile?.dietary_preferences || [];
    if (prefs.length === 0) return 'No restrictions';
    if (prefs.length === 1) {
      const opt = DIETARY_OPTIONS.find(o => o.id === prefs[0]);
      return opt?.label || prefs[0];
    }
    return `${prefs.length} preferences`;
  };

  const getPartnerInfo = () => {
    if (!household) return { subtitle: 'No household linked', name: null };
    
    const partner = householdMembers.find(m => m.id !== user?.id);
    if (partner) {
      return { 
        subtitle: partner.name || 'Partner joined',
        name: partner.name,
      };
    }
    return { subtitle: 'Waiting for partner to join', name: null };
  };

  const partnerInfo = getPartnerInfo();

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Settings" showBack />
      
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        {/* Profile Section */}
        <Card style={styles.profileCard}>
          <View style={styles.profileCardContent}>
            <View style={styles.profileContent}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {profile?.name?.charAt(0)?.toUpperCase() || '?'}
                </Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{profile?.name || 'User'}</Text>
                <Text style={styles.profileEmail}>{user?.email}</Text>
              </View>
            </View>
          </View>
        </Card>

        {/* Household Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏠 Household</Text>
          <Card style={styles.settingsCard}>
            <View style={styles.settingsCardContent}>
              {household ? (
                <>
                  <SettingRow
                    icon="💑"
                    title="Partner"
                    subtitle={partnerInfo.subtitle}
                  />
                  <View style={styles.divider} />
                  <SettingRow
                    icon="🔗"
                    title="Invite Code"
                    subtitle={household.code}
                  />
                  <View style={styles.divider} />
                  <SettingRow
                    icon="🚪"
                    title="Leave Household"
                    subtitle="Leave this household"
                    onPress={handleLeaveHousehold}
                    danger
                  />
                </>
              ) : (
                <SettingRow
                  icon="💑"
                  title="Link Household"
                  subtitle="Create or join a household"
                  onPress={() => setShowHouseholdModal(true)}
                />
              )}
              <View style={styles.divider} />
              <SettingRow
                icon="🥗"
                title="Dietary Preferences"
                subtitle={getDietaryLabel()}
                onPress={() => {
                  setSelectedDiets(profile?.dietary_preferences || []);
                  setShowDietaryModal(true);
                }}
              />
            </View>
          </Card>
        </View>

        {/* Preferences Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚙️ Preferences</Text>
          <Card style={styles.settingsCard}>
            <View style={styles.settingsCardContent}>
              <SettingRow
                icon="🔔"
                title="Notifications"
                subtitle="Get notified when partner swipes"
                rightElement={
                  <Switch
                    value={notificationsEnabled}
                    onValueChange={(value) => {
                      haptics.selection();
                      setNotificationsEnabled(value);
                    }}
                    trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
                    thumbColor={notificationsEnabled ? COLORS.primary : COLORS.textMuted}
                  />
                }
              />
              <View style={styles.divider} />
              <SettingRow
                icon="🔊"
                title="Sound Effects"
                subtitle="Play sounds on match"
                rightElement={
                  <Switch
                    value={soundEnabled}
                    onValueChange={(value) => {
                      haptics.selection();
                      setSoundEnabled(value);
                    }}
                    trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
                    thumbColor={soundEnabled ? COLORS.primary : COLORS.textMuted}
                  />
                }
              />
            </View>
          </Card>
        </View>

        {/* Support Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💬 Support</Text>
          <Card style={styles.settingsCard}>
            <View style={styles.settingsCardContent}>
              <SettingRow
                icon="❓"
                title="Help & FAQ"
                onPress={() => {}}
              />
              <View style={styles.divider} />
              <SettingRow
                icon="📧"
                title="Contact Support"
                onPress={() => {}}
              />
              <View style={styles.divider} />
              <SettingRow
                icon="📜"
                title="Terms & Privacy"
                onPress={() => {}}
              />
            </View>
          </Card>
        </View>

        {/* Sign Out */}
        <View style={styles.section}>
          <Button
            title="Sign Out"
            onPress={handleSignOut}
            variant="danger"
            size="large"
            fullWidth
          />
        </View>

        {/* Version */}
        <Text style={styles.version}>Munch Match v1.0.0</Text>
      </ScrollView>

      {/* Dietary Preferences Modal */}
      <Modal
        visible={showDietaryModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowDietaryModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Pressable 
              onPress={() => setShowDietaryModal(false)}
              style={styles.modalHeaderButton}
            >
              <Text style={styles.modalCancel}>Cancel</Text>
            </Pressable>
            <Text style={styles.modalTitle}>🥗 Dietary Preferences</Text>
            <View style={styles.modalHeaderButton} />
          </View>
          
          <ScrollView 
            contentContainerStyle={styles.modalContent}
            overScrollMode="never"
          >
            <Text style={styles.modalSubtitle}>
              Select all dietary preferences that apply to you.
            </Text>
            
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
          </ScrollView>
          
          <View style={styles.modalFooter}>
            <Button
              title="Save Preferences"
              onPress={saveDietaryPreferences}
              loading={savingDiets}
              size="large"
              fullWidth
            />
          </View>
        </SafeAreaView>
      </Modal>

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
            <Pressable 
              onPress={() => {
                setShowHouseholdModal(false);
                resetHouseholdModal();
              }}
              style={styles.modalHeaderButton}
            >
              <Text style={styles.modalCancel}>
                {createdCode ? 'Done' : 'Cancel'}
              </Text>
            </Pressable>
            <Text style={styles.modalTitle}>💑 Link Household</Text>
            <View style={styles.modalHeaderButton} />
          </View>
          
          <ScrollView 
            contentContainerStyle={styles.modalContent}
            overScrollMode="never"
          >
            {!householdMode && !createdCode && (
              <>
                <Text style={styles.modalSubtitle}>
                  Connect with your partner to start swiping together!
                </Text>
                
                {/* Create Option */}
                <Card 
                  style={styles.optionCard}
                  onPress={() => {
                    haptics.medium();
                    setHouseholdMode('create');
                  }}
                >
                  <View style={styles.optionCardContent}>
                    <Text style={styles.optionEmoji}>🏠</Text>
                    <View style={styles.optionContent}>
                      <Text style={styles.optionTitle}>Create a Household</Text>
                      <Text style={styles.optionSubtitle}>
                        Get a code to share with your partner
                      </Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </View>
                </Card>

                {/* Join Option */}
                <Card 
                  style={styles.optionCard}
                  onPress={() => {
                    haptics.medium();
                    setHouseholdMode('join');
                  }}
                >
                  <View style={styles.optionCardContent}>
                    <Text style={styles.optionEmoji}>🔗</Text>
                    <View style={styles.optionContent}>
                      <Text style={styles.optionTitle}>Join a Household</Text>
                      <Text style={styles.optionSubtitle}>
                        Enter a code from your partner
                      </Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </View>
                </Card>
              </>
            )}

            {/* Create Flow */}
            {householdMode === 'create' && !createdCode && (
              <Card style={styles.flowCard}>
                <View style={styles.flowCardContent}>
                  <Text style={styles.flowTitle}>Create Your Household</Text>
                  <Text style={styles.flowSubtitle}>
                    We'll generate a unique code you can share with your partner.
                  </Text>
                  
                  {householdError && (
                    <View style={styles.errorContainer}>
                      <Text style={styles.errorIcon}>⚠️</Text>
                      <Text style={styles.errorText}>{householdError}</Text>
                    </View>
                  )}
                  
                  <Button
                    title="🎲 Generate Invite Code"
                    onPress={handleCreateHousehold}
                    loading={householdLoading}
                    size="large"
                    fullWidth
                  />
                  
                  <Pressable 
                    onPress={() => {
                      haptics.light();
                      setHouseholdMode(null);
                      setHouseholdError(null);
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
                    Share this code with your partner!
                  </Text>
                  
                  <View style={styles.codeBox}>
                    <Text style={styles.code}>{createdCode}</Text>
                  </View>
                  
                  <Text style={styles.codeHint}>
                    💡 Your partner can enter this in their app to join
                  </Text>
                </View>
              </Card>
            )}

            {/* Join Flow */}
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
                      setHouseholdError(null);
                    }}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    error={householdError || undefined}
                  />
                  
                  <Button
                    title="Join Household"
                    onPress={handleJoinHousehold}
                    loading={householdLoading}
                    disabled={!inviteCode.trim()}
                    size="large"
                    fullWidth
                  />
                  
                  <Pressable 
                    onPress={() => {
                      haptics.light();
                      setHouseholdMode(null);
                      setHouseholdError(null);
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
  profileCard: {
    marginBottom: SPACING.lg,
  },
  profileCardContent: {
    padding: SPACING.lg,
  },
  profileContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
    borderWidth: BORDERS.thick,
    borderColor: COLORS.primaryDark,
    ...SHADOWS.card,
  },
  avatarText: {
    ...TYPOGRAPHY.h1,
    color: COLORS.surface,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  profileEmail: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    marginBottom: SPACING.sm,
    marginLeft: SPACING.xs,
  },
  settingsCard: {
    overflow: 'hidden',
  },
  settingsCardContent: {
    paddingVertical: SPACING.xs,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TOUCH_TARGET + SPACING.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  settingRowPressed: {
    backgroundColor: COLORS.surfaceElevated,
  },
  settingIcon: {
    fontSize: 24,
    marginRight: SPACING.md,
    width: 32,
    textAlign: 'center',
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.text,
  },
  settingTitleDanger: {
    color: COLORS.danger,
  },
  settingSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  chevron: {
    fontSize: 24,
    color: COLORS.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.md,
  },
  version: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.md,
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
  modalHeaderButton: {
    minWidth: 60,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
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
  },
  modalSubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  modalFooter: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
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
  optionCard: {
    marginBottom: SPACING.md,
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
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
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
});
