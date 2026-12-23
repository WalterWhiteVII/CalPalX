import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import {
  authenticateWithPin,
  createUserAccount,
  isAdminUsername,
  normalizeUsername,
  resetAccountPin,
} from './src/core/auth';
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
  saveSessionUsername,
  saveUsageEvents,
  saveUserLlmSettings,
  saveUserMeals,
  saveUserProfile,
  saveUserWeights,
} from './src/storage/store';
import { COLORS, SHADOW } from './src/theme/colors';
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

  const [currentUsername, setCurrentUsername] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Record<string, UserAccount>>({});
  const [usageEvents, setUsageEvents] = useState<UsageEvent[]>([]);

  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [weights, setWeights] = useState<WeightLogEntry[]>([]);
  const [llmSettings, setLlmSettings] = useState<LlmSettings>(DEFAULT_LLM_SETTINGS);

  useEffect(() => {
    loadGlobalAuthState().then(async (globalState) => {
      let nextAccounts = globalState.accounts;
      const uname = globalState.currentUsername;

      if (uname) {
        if (!nextAccounts[uname]) {
          nextAccounts = { ...nextAccounts, [uname]: createUserAccount(uname, '0000') };
          saveAccounts(nextAccounts).catch(() => {});
        }
        const userState = await loadUserState(uname);
        setProfile(userState.profile);
        setMeals(userState.meals);
        setWeights(userState.weights);
        setLlmSettings(userState.llmSettings);
      }

      setAccounts(nextAccounts);
      setUsageEvents(globalState.usageEvents);
      setCurrentUsername(uname);
      setReady(true);
    });
  }, []);

  // Android hardware back button: return to Today tab instead of abruptly exiting
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (currentUsername && activeTab !== 'today') {
        setActiveTab('today');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [currentUsername, activeTab]);

  const currentAccount: UserAccount | null = useMemo(() => {
    if (!currentUsername) return null;
    return accounts[currentUsername] ?? createUserAccount(currentUsername, '0000');
  }, [accounts, currentUsername]);

  const isAdmin = currentAccount ? isAdminUsername(currentAccount.username) : false;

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

  function patchAccount(username: string, updater: (acc: UserAccount) => UserAccount) {
    const norm = normalizeUsername(username);
    setAccounts((prev) => {
      const base = prev[norm] ?? createUserAccount(norm, '0000');
      const next = { ...prev, [norm]: updater(base) };
      saveAccounts(next).catch(() => {});
      return next;
    });
  }

  async function hydrateSession(username: string) {
    setUserLoading(true);
    const userState = await loadUserState(username);
    setProfile(userState.profile);
    setMeals(userState.meals);
    setWeights(userState.weights);
    setLlmSettings(userState.llmSettings);
    setCurrentUsername(username);
    setActiveTab('today');
    setUserLoading(false);
  }

  function handleSignInWithPin(rawUsername: string, pin: string): { ok: boolean; error?: string } {
    const now = Date.now();
    const res = authenticateWithPin(accounts, rawUsername, pin, now);
    if (!res.ok) {
      return { ok: false, error: res.error };
    }

    setAccounts(res.accounts);
    saveAccounts(res.accounts).catch(() => {});
    saveSessionUsername(res.account.username).catch(() => {});
    appendEvent({
      id: `ev-login-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      date: formatIsoDate(new Date(now)),
      username: res.account.username,
      type: 'login',
    });

    hydrateSession(res.account.username).catch(() => {});
    return { ok: true };
  }

  function handleResetPin(rawUsername: string, newPin: string): { ok: boolean; error?: string } {
    const now = Date.now();
    const res = resetAccountPin(accounts, rawUsername, newPin, now);
    if (!res.ok) {
      return { ok: false, error: res.error };
    }

    setAccounts(res.accounts);
    saveAccounts(res.accounts).catch(() => {});
    saveSessionUsername(res.account.username).catch(() => {});
    appendEvent({
      id: `ev-reset-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      date: formatIsoDate(new Date(now)),
      username: res.account.username,
      type: 'pin_reset',
    });

    hydrateSession(res.account.username).catch(() => {});
    return { ok: true };
  }

  function handleLogout() {
    saveSessionUsername(null).catch(() => {});
    setCurrentUsername(null);
    setActiveTab('today');
  }

  function handleUpdateProfile(next: UserProfile) {
    if (!currentUsername) return;
    setProfile(next);
    saveUserProfile(currentUsername, next).catch(() => {});
  }

  function handlePhotoScanSuccess(meta: {
    tokensUsed: number;
    groundedRatio: number;
    mealTitle: string;
    provider: string;
    model: string;
  }) {
    if (!currentUsername) return;
    const now = Date.now();
    patchAccount(currentUsername, (acc) => ({
      ...acc,
      uploadsUsed: acc.uploadsUsed + 1,
      totalTokensUsed: acc.totalTokensUsed + meta.tokensUsed,
      lastActiveAt: now,
    }));

    appendEvent({
      id: `ev-scan-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      date: formatIsoDate(new Date(now)),
      username: currentUsername,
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
    if (!currentUsername) return;
    const now = Date.now();
    appendEvent({
      id: `ev-err-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      date: formatIsoDate(new Date(now)),
      username: currentUsername,
      type: 'photo_scan_error',
      provider,
      model,
      errorMessage,
    });
  }

  function handleSaveMeal(meal: MealEntry, sourceMethod: MealSourceMethod) {
    if (!currentUsername) return;
    const now = Date.now();
    setMeals((prev) => {
      const next = [meal, ...prev];
      saveUserMeals(currentUsername, next).catch(() => {});
      return next;
    });

    patchAccount(currentUsername, (acc) => ({
      ...acc,
      totalMealsLogged: acc.totalMealsLogged + 1,
      lastActiveAt: now,
    }));

    appendEvent({
      id: `ev-meal-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      date: formatIsoDate(new Date(now)),
      username: currentUsername,
      type: 'meal_logged',
      mealTitle: meal.title,
      sourceMethod,
      tokensUsed: meal.tokensUsed,
      groundedRatio: meal.groundedRatio,
    });

    setActiveTab('today');
  }

  function handleDeleteMeal(mealId: string) {
    if (!currentUsername) return;
    setMeals((prev) => {
      const next = prev.filter((m) => m.id !== mealId);
      saveUserMeals(currentUsername, next).catch(() => {});
      return next;
    });
  }

  function handleLogWeight(entry: WeightLogEntry) {
    if (!currentUsername) return;
    setWeights((prev) => {
      const filtered = prev.filter((w) => w.date !== entry.date);
      const next = [...filtered, entry].sort((a, b) => a.date.localeCompare(b.date));
      saveUserWeights(currentUsername, next).catch(() => {});
      return next;
    });
  }

  function handleUpdateLlmSettings(next: LlmSettings) {
    if (!currentUsername) return;
    setLlmSettings(next);
    saveUserLlmSettings(currentUsername, next).catch(() => {});
  }

  function handleResetUserUploads(username: string) {
    patchAccount(username, (acc) => ({ ...acc, uploadsUsed: 0 }));
  }

  function handleAddUserCredits(username: string, extraScans: number) {
    patchAccount(username, (acc) => ({ ...acc, uploadLimit: acc.uploadLimit + extraScans }));
  }

  const tabs = useMemo(() => {
    const base: Array<{
      id: TabId;
      label: string;
      icon: keyof typeof Ionicons.glyphMap;
      activeIcon: keyof typeof Ionicons.glyphMap;
      activeColor: string;
      activeBg: string;
    }> = [
      {
        id: 'today',
        label: 'Today',
        icon: 'today-outline',
        activeIcon: 'today',
        activeColor: COLORS.primaryDark,
        activeBg: COLORS.primarySoft,
      },
      {
        id: 'scan',
        label: 'Snap',
        icon: 'camera-outline',
        activeIcon: 'camera',
        activeColor: COLORS.coral,
        activeBg: COLORS.coralSoft,
      },
      {
        id: 'goal',
        label: 'Goal',
        icon: 'analytics-outline',
        activeIcon: 'analytics',
        activeColor: COLORS.indigoDark,
        activeBg: COLORS.indigoSoft,
      },
    ];
    if (isAdmin) {
      base.push({
        id: 'admin',
        label: 'Admin',
        icon: 'shield-checkmark-outline',
        activeIcon: 'shield-checkmark',
        activeColor: COLORS.sky,
        activeBg: COLORS.skySoft,
      });
    }
    return base;
  }, [isAdmin]);

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={styles.outerShell}>
        <SafeAreaView style={styles.appFrame} edges={['top', 'bottom']}>
          {!ready || userLoading ? (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : !currentAccount ? (
            <AuthScreen
              existingUsernames={Object.keys(accounts)}
              onSignInWithPin={handleSignInWithPin}
              onResetPin={handleResetPin}
            />
          ) : (
            <>
              <View style={styles.screenArea}>
                {activeTab === 'today' && (
                  <TodayScreen
                    username={currentAccount.username}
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
                    onLogout={handleLogout}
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
                    onSignOut={handleLogout}
                  />
                )}

                {activeTab === 'admin' && isAdmin && (
                  <AdminScreen
                    adminUsername={currentAccount.username}
                    accounts={Object.values(accounts)}
                    usageEvents={usageEvents}
                    onResetUserUploads={handleResetUserUploads}
                    onAddUserCredits={handleAddUserCredits}
                    onLogout={handleLogout}
                  />
                )}
              </View>

              {/* Colorful Pill-Highlighted Bottom Dock */}
              <View style={[styles.tabBar, SHADOW.card]}>
                {tabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <Pressable
                      key={tab.id}
                      style={[
                        styles.tabBtn,
                        active && { backgroundColor: tab.activeBg },
                      ]}
                      onPress={() => setActiveTab(tab.id)}
                    >
                      <Ionicons
                        name={active ? tab.activeIcon : tab.icon}
                        size={21}
                        color={active ? tab.activeColor : COLORS.textMuted}
                      />
                      <Text
                        style={[
                          styles.tabLabel,
                          active && { color: tab.activeColor, fontWeight: '900' },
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
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  outerShell: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#DCE6F9' : COLORS.bg,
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
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 8,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 7,
    borderRadius: 14,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
});
