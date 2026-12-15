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
import {
  calculateDailyProgress,
  calculateGoalProjection,
  calculateMetabolism,
  calculateRollingAverageDeficit,
  DEFAULT_PROFILE,
  formatIsoDate,
} from './src/core/metabolism';
import { DEFAULT_LLM_SETTINGS } from './src/core/photoAnalyzer';
import { GoalScreen } from './src/screens/GoalScreen';
import { ScanScreen } from './src/screens/ScanScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import {
  loadAppState,
  saveLlmSettings,
  saveMeals,
  saveProfile,
  saveWeights,
} from './src/storage/store';
import { COLORS } from './src/theme/colors';
import { LlmSettings, MealEntry, UserProfile, WeightLogEntry } from './src/types';

type TabId = 'today' | 'scan' | 'goal';

export default function App() {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [selectedDate, setSelectedDate] = useState(() => formatIsoDate(new Date()));

  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [weights, setWeights] = useState<WeightLogEntry[]>([]);
  const [llmSettings, setLlmSettings] = useState<LlmSettings>(DEFAULT_LLM_SETTINGS);

  useEffect(() => {
    loadAppState().then((state) => {
      setProfile(state.profile);
      setMeals(state.meals);
      setWeights(state.weights);
      setLlmSettings(state.llmSettings);
      setReady(true);
    });
  }, []);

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

  function handleUpdateProfile(next: UserProfile) {
    setProfile(next);
    saveProfile(next).catch(() => {});
  }

  function handleSaveMeal(meal: MealEntry) {
    setMeals((prev) => {
      const next = [meal, ...prev];
      saveMeals(next).catch(() => {});
      return next;
    });
    setActiveTab('today');
  }

  function handleDeleteMeal(mealId: string) {
    setMeals((prev) => {
      const next = prev.filter((m) => m.id !== mealId);
      saveMeals(next).catch(() => {});
      return next;
    });
  }

  function handleLogWeight(entry: WeightLogEntry) {
    setWeights((prev) => {
      const filtered = prev.filter((w) => w.date !== entry.date);
      const next = [...filtered, entry].sort((a, b) => a.date.localeCompare(b.date));
      saveWeights(next).catch(() => {});
      return next;
    });
  }

  function handleUpdateLlmSettings(next: LlmSettings) {
    setLlmSettings(next);
    saveLlmSettings(next).catch(() => {});
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={styles.outerShell}>
        <SafeAreaView style={styles.appFrame} edges={['top', 'bottom']}>
          {!ready ? (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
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
                    rollingAvgDeficit={rollingAvg}
                    unitSystem={profile.unitSystem}
                    onOpenScan={() => setActiveTab('scan')}
                    onDeleteMeal={handleDeleteMeal}
                  />
                )}

                {activeTab === 'scan' && (
                  <ScanScreen
                    selectedDate={selectedDate}
                    llmSettings={llmSettings}
                    onSaveMeal={handleSaveMeal}
                    onOpenSettings={() => setActiveTab('goal')}
                  />
                )}

                {activeTab === 'goal' && (
                  <GoalScreen
                    profile={profile}
                    metabolism={metabolism}
                    projection={projection}
                    weights={weights}
                    llmSettings={llmSettings}
                    onUpdateProfile={handleUpdateProfile}
                    onLogWeight={handleLogWeight}
                    onUpdateLlmSettings={handleUpdateLlmSettings}
                  />
                )}
              </View>

              {/* Simple 3-Tab Bottom Navigation */}
              <View style={styles.tabBar}>
                {(
                  [
                    { id: 'today', label: 'Today', icon: 'today-outline', activeIcon: 'today' },
                    { id: 'scan', label: 'Snap', icon: 'camera-outline', activeIcon: 'camera' },
                    {
                      id: 'goal',
                      label: 'BMR & Goal',
                      icon: 'analytics-outline',
                      activeIcon: 'analytics',
                    },
                  ] as const
                ).map((tab) => {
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
                        color={active ? COLORS.primary : COLORS.textMuted}
                      />
                      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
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
});
