import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { createUserAccount, isAdminEmail, normalizeEmail } from './src/core/auth';
import {
  calculateDailyProgress,
  calculateGoalProjection,
  calculateMetabolism,
  calculateRollingAverageDeficit,
  DEFAULT_PROFILE,
  formatIsoDate,
} from './src/core/metabolism';
import {
  buildWeeklyProgress,
  calculateWeightJourney,
  getDailyMood,
} from './src/core/progress';
import { DEFAULT_LLM_SETTINGS } from './src/core/photoAnalyzer';
import { AdminScreen } from './src/screens/AdminScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { GoalScreen } from './src/screens/GoalScreen';
import { MealSourceMethod, ScanScreen } from './src/screens/ScanScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import {
  loadGlobalAuthState,
  loadUserState,
  saveAccounts,
  saveSessionEmail,
  saveUsageEvents,
  saveUserLlmSettings,
  saveUserMeals,
  saveUserProfile,
  saveUserWeights,
  upsertUserLogin,
} from './src/storage/store';
import { COLORS } from './src/theme/colors';
import {
  LlmSettings,
  MealEntry,
  UsageEvent,
  UserAccount,
  UserProfile,
  WeightLogEntry,
} from './src/types';

type TabId = 'today' | 'scan' | 'goal' | 'admin';

export default function App() {
  const [ready, setReady] = useState(false);
  const [userLoading, setUserLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [selectedDate, setSelectedDate] = useState(() => formatIsoDate(new Date()));

  // Global auth + admin telemetry state
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Record<string, UserAccount>>({});
  const [usageEvents, setUsageEvents] = useState<UsageEvent[]>([]);

  // Per-user workspace state
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [weights, setWeights] = useState<WeightLogEntry[]>([]);
  const [llmSettings, setLlmSettings] = useState<LlmSettings>(DEFAULT_LLM_SETTINGS);

  useEffect(() => {
    loadGlobalAuthState().then(async (globalState) => {
      let nextAccounts = globalState.accounts;
      const email = globalState.currentUserEmail;

      if (email) {
        if (!nextAccounts[email]) {
          nextAccounts = { ...nextAccounts, [email]: createUserAccount(email) };
          saveAccounts(nextAccounts).catch(() => {});
        }
        const userState = await loadUserState(email);
        setProfile(userState.profile);
        setMeals(userState.meals);
        setWeights(userState.weights);
        setLlmSettings(userState.llmSettings);
      }

      setAccounts(nextAccounts);
      setUsageEvents(globalState.usageEvents);
      setCurrentUserEmail(email);
      setReady(true);
    });
  }, []);

  const currentAccount: UserAccount | null = useMemo(() => {
    if (!currentUserEmail) return null;
    return accounts[currentUserEmail] ?? createUserAccount(currentUserEmail);
  }, [accounts, currentUserEmail]);

  const isAdmin = currentAccount ? isAdminEmail(currentAccount.email) : false;

  const metabolism = useMemo(() => calculateMetabolism(profile), [profile]);

  const mealsForDay = useMemo(
    () =>
      meals
        .filter((m) => m.date === selectedDate)
        .sort((a, b) => b.timestamp - a.timestamp),
    [meals, selectedDate]
  );

  const progress = useMemo(
    () => calculateDailyProgress(mealsForDay, metabolism),
    [mealsForDay, metabolism]
  );

  const rollingAvg = useMemo(
    () => calculateRollingAverageDeficit(meals, metabolism.tdee, 7),
    [meals, metabolism.tdee]
  );

  // Use 7-day rolling deficit once 3+ days are logged; otherwise use target daily deficit
  const projection = useMemo(() => {
    const observed = rollingAvg && rollingAvg.daysLogged >= 3 ? rollingAvg.avgDeficit : undefined;
    return calculateGoalProjection(profile, observed);
  }, [profile, rollingAvg]);

  const weeklyProgress = useMemo(
    () => buildWeeklyProgress(meals, metabolism.dailyTargetCalories),
    [meals, metabolism.dailyTargetCalories]
  );

  const weightJourney = useMemo(
    () => calculateWeightJourney(profile.currentWeightKg, profile.goalWeightKg, weights),
    [profile.currentWeightKg, profile.goalWeightKg, weights]
  );

  const dailyMood = useMemo(
    () =>
      getDailyMood(
        progress.intakeCalories,
        metabolism.dailyTargetCalories,
        weeklyProgress.streakDays
      ),
    [progress.intakeCalories, metabolism.dailyTargetCalories, weeklyProgress.streakDays]
  );

  function appendEvent(ev: UsageEvent) {
    setUsageEvents((prev) => {
      const next = [...prev, ev];
      saveUsageEvents(next).catch(() => {});
      return next;
    });
  }

  function patchAccount(email: string, updater: (acc: UserAccount) => UserAccount) {
    const norm = normalizeEmail(email);
    setAccounts((prev) => {
      const base = prev[norm] ?? createUserAccount(norm);
      const next = { ...prev, [norm]: updater(base) };
      saveAccounts(next).catch(() => {});
      return next;
    });
  }

  async function handleAuthenticated(rawEmail: string) {
    const email = normalizeEmail(rawEmail);
    setUserLoading(true);
    const { accounts: nextAccounts, loginEvent } = upsertUserLogin(accounts, email);
    setAccounts(nextAccounts);
    saveAccounts(nextAccounts).catch(() => {});
    saveSessionEmail(email).catch(() => {});
    appendEvent(loginEvent);

    const userState = await loadUserState(email);
    setProfile(userState.profile);
    setMeals(userState.meals);
    setWeights(userState.weights);
    setLlmSettings(userState.llmSettings);
    setCurrentUserEmail(email);
    setActiveTab('today');
    setUserLoading(false);
  }

  function handleSignOut() {
    saveSessionEmail(null).catch(() => {});
    setCurrentUserEmail(null);
    setActiveTab('today');
  }

  function handleUpdateProfile(next: UserProfile) {
    if (!currentUserEmail) return;
    setProfile(next);
    saveUserProfile(currentUserEmail, next).catch(() => {});
  }

  function handlePhotoScanSuccess(meta: {
    tokensUsed: number;
    groundedRatio: number;
    mealTitle: string;
    provider: string;
    model: string;
  }) {
    if (!currentUserEmail) return;
    const now = Date.now();
    patchAccount(currentUserEmail, (acc) => ({
      ...acc,
      uploadsUsed: acc.uploadsUsed + 1,
      totalTokensUsed: acc.totalTokensUsed + meta.tokensUsed,
      lastActiveAt: now,
    }));

    appendEvent({
      id: `ev-scan-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      date: formatIsoDate(new Date(now)),
      userEmail: currentUserEmail,
      type: 'photo_scan',
      provider: meta.provider,
      model: meta.model,
      tokensUsed: meta.tokensUsed,
      groundedRatio: meta.groundedRatio,
      mealTitle: meta.mealTitle,
      sourceMethod: 'photo',
    });
  }

  function handlePhotoScanError(errorMessage: string, provider: string, model: string) {
    if (!currentUserEmail) return;
    const now = Date.now();
    appendEvent({
      id: `ev-err-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      date: formatIsoDate(new Date(now)),
      userEmail: currentUserEmail,
      type: 'photo_scan_error',
      provider,
      model,
      errorMessage,
    });
  }

  function handleSaveMeal(meal: MealEntry, sourceMethod: MealSourceMethod) {
    if (!currentUserEmail) return;
    const now = Date.now();
    setMeals((prev) => {
      const next = [meal, ...prev];
      saveUserMeals(currentUserEmail, next).catch(() => {});
      return next;
    });

    patchAccount(currentUserEmail, (acc) => ({
      ...acc,
      totalMealsLogged: acc.totalMealsLogged + 1,
      lastActiveAt: now,
    }));

    appendEvent({
      id: `ev-meal-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      date: formatIsoDate(new Date(now)),
      userEmail: currentUserEmail,
      type: 'meal_logged',
      mealTitle: meal.title,
      sourceMethod,
      tokensUsed: meal.tokensUsed,
      groundedRatio: meal.groundedRatio,
    });

    setActiveTab('today');
  }

  function handleDeleteMeal(mealId: string) {
    if (!currentUserEmail) return;
    setMeals((prev) => {
      const next = prev.filter((m) => m.id !== mealId);
      saveUserMeals(currentUserEmail, next).catch(() => {});
      return next;
    });
  }

  function handleLogWeight(entry: WeightLogEntry) {
    if (!currentUserEmail) return;
    setWeights((prev) => {
      const filtered = prev.filter((w) => w.date !== entry.date);
      const next = [...filtered, entry].sort((a, b) => a.date.localeCompare(b.date));
      saveUserWeights(currentUserEmail, next).catch(() => {});
      return next;
    });
  }

  function handleUpdateLlmSettings(next: LlmSettings) {
    if (!currentUserEmail) return;
    setLlmSettings(next);
    saveUserLlmSettings(currentUserEmail, next).catch(() => {});
  }

  function handleResetUserUploads(email: string) {
    patchAccount(email, (acc) => ({ ...acc, uploadsUsed: 0 }));
  }

  function handleAddUserCredits(email: string, extraScans: number) {
    patchAccount(email, (acc) => ({ ...acc, uploadLimit: acc.uploadLimit + extraScans }));
  }

  const tabs = useMemo(() => {
    const base: Array<{
      id: TabId;
      label: string;
      icon: keyof typeof Ionicons.glyphMap;
      activeIcon: keyof typeof Ionicons.glyphMap;
    }> = [
      { id: 'today', label: 'Today', icon: 'today-outline', activeIcon: 'today' },
      { id: 'scan', label: 'Snap', icon: 'camera-outline', activeIcon: 'camera' },
      { id: 'goal', label: 'BMR & Goal', icon: 'analytics-outline', activeIcon: 'analytics' },
    ];
    if (isAdmin) {
      base.push({
        id: 'admin',
        label: 'Admin',
        icon: 'shield-checkmark-outline',
        activeIcon: 'shield-checkmark',
      });
    }
    return base;
  }, [isAdmin]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={styles.outerShell}>
        <SafeAreaView style={styles.appFrame} edges={['top', 'bottom']}>
          {!ready || userLoading ? (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : !currentAccount ? (
            <AuthScreen onAuthenticated={handleAuthenticated} />
          ) : (
            <>
              <View style={styles.screenArea}>
                {activeTab === 'today' && (
                  <TodayScreen
                    selectedDate={selectedDate}
                    onChangeDate={setSelectedDate}
                    mealsForDay={mealsForDay}
                    metabolism={metabolism}
                    progress={progress}
                    projection={projection}
                    weeklyProgress={weeklyProgress}
                    weightJourney={weightJourney}
                    dailyMood={dailyMood}
                    rollingAvgDeficit={rollingAvg}
                    unitSystem={profile.unitSystem}
                    onOpenScan={() => setActiveTab('scan')}
                    onDeleteMeal={handleDeleteMeal}
                  />
                )}

                {activeTab === 'scan' && (
                  <ScanScreen
                    selectedDate={selectedDate}
                    account={currentAccount}
                    llmSettings={llmSettings}
                    onSaveMeal={handleSaveMeal}
                    onPhotoScanSuccess={handlePhotoScanSuccess}
                    onPhotoScanError={handlePhotoScanError}
                    onOpenSettings={() => setActiveTab('goal')}
                  />
                )}

                {activeTab === 'goal' && (
                  <GoalScreen
                    account={currentAccount}
                    profile={profile}
                    metabolism={metabolism}
                    projection={projection}
                    weights={weights}
                    llmSettings={llmSettings}
                    onUpdateProfile={handleUpdateProfile}
                    onLogWeight={handleLogWeight}
                    onUpdateLlmSettings={handleUpdateLlmSettings}
                    onSignOut={handleSignOut}
                  />
                )}

                {activeTab === 'admin' && isAdmin && (
                  <AdminScreen
                    adminEmail={currentAccount.email}
                    accounts={Object.values(accounts)}
                    usageEvents={usageEvents}
                    onResetUserUploads={handleResetUserUploads}
                    onAddUserCredits={handleAddUserCredits}
                  />
                )}
              </View>

              {/* Bottom Navigation (4th Admin tab visible only for admin email) */}
              <View style={styles.tabBar}>
                {tabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <Pressable
                      key={tab.id}
                      style={styles.tabBtn}
                      onPress={() => setActiveTab(tab.id)}
                    >
                      <Ionicons
                        name={active ? tab.activeIcon : tab.icon}
                        size={22}
                        color={
                          active
                            ? tab.id === 'admin'
                              ? COLORS.info
                              : COLORS.primary
                            : COLORS.textMuted
                        }
                      />
                      <Text
                        style={[
                          styles.tabLabel,
                          active &&
                            (tab.id === 'admin' ? styles.tabLabelAdminActive : styles.tabLabelActive),
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  outerShell: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#E2E8F0' : COLORS.bg,
    alignItems: 'center',
  },
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 440 : undefined,
    backgroundColor: COLORS.bg,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenArea: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    paddingBottom: 8,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  tabLabelActive: {
    color: COLORS.primary,
  },
  tabLabelAdminActive: {
    color: COLORS.info,
  },
});
