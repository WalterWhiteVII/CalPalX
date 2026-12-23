import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CalorieRing } from '../components/CalorieRing';
import { DeficitBanner } from '../components/DeficitBanner';
import { GoalProgressTracker } from '../components/GoalProgressTracker';
import { formatFriendlyDate, formatIsoDate } from '../core/metabolism';
import { DailyMood, WeeklyProgressSummary, WeightJourney } from '../core/progress';
import { COLORS, SHADOW } from '../theme/colors';
import {
  DailyProgress,
  GoalProjection,
  MealEntry,
  MealType,
  MetabolismSummary,
  UnitSystem,
} from '../types';

interface TodayScreenProps {
  username: string;
  selectedDate: string;
  onChangeDate: (isoDate: string) => void;
  mealsForDay: MealEntry[];
  metabolism: MetabolismSummary;
  progress: DailyProgress;
  projection: GoalProjection;
  weeklyProgress: WeeklyProgressSummary;
  weightJourney: WeightJourney;
  dailyMood: DailyMood;
  rollingAvgDeficit: { avgDeficit: number; daysLogged: number } | null;
  unitSystem: UnitSystem;
  onOpenScan: () => void;
  onDeleteMeal: (mealId: string) => void;
  onLogout: () => void;
}

const MEAL_EMOJI: Record<MealType, string> = {
  breakfast: '🍳',
  lunch: '🥗',
  dinner: '🍽️',
  snack: '🍎',
};

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return formatIsoDate(dt);
}

export const TodayScreen: React.FC<TodayScreenProps> = ({
  username,
  selectedDate,
  onChangeDate,
  mealsForDay,
  metabolism,
  progress,
  projection,
  weeklyProgress,
  weightJourney,
  dailyMood,
  rollingAvgDeficit,
  unitSystem,
  onOpenScan,
  onDeleteMeal,
  onLogout,
}) => {
  const todayIso = formatIsoDate(new Date());
  const isToday = selectedDate === todayIso;
  const displayName = username.includes('@') ? username.split('@')[0] : username;

  const proteinGoalG = Math.max(60, Math.round((metabolism.dailyTargetCalories * 0.3) / 4));
  const carbsGoalG = Math.max(80, Math.round((metabolism.dailyTargetCalories * 0.4) / 4));
  const fatGoalG = Math.max(35, Math.round((metabolism.dailyTargetCalories * 0.3) / 9));

  const macroCards = [
    {
      emoji: '💪',
      label: 'Protein',
      value: progress.macros.proteinG,
      goal: proteinGoalG,
      color: COLORS.protein,
      bg: COLORS.proteinSoft,
    },
    {
      emoji: '⚡',
      label: 'Carbs',
      value: progress.macros.carbsG,
      goal: carbsGoalG,
      color: COLORS.carbs,
      bg: COLORS.carbsSoft,
    },
    {
      emoji: '🥑',
      label: 'Fat',
      value: progress.macros.fatG,
      goal: fatGoalG,
      color: COLORS.fat,
      bg: COLORS.fatSoft,
    },
  ];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Vibrant Colorful Top Hero Banner */}
      <View style={[styles.topBanner, SHADOW.card]}>
        <View style={styles.bannerTopRow}>
          <View style={styles.brandGroup}>
            <Text style={styles.brand}>🥑 CalPalX</Text>
            <Text style={styles.greeting}>Hey, {displayName}!</Text>
          </View>

          <View style={styles.bannerActions}>
            <View style={styles.streakBadge}>
              <Text style={styles.streakBadgeText}>🔥 {weeklyProgress.streakDays}d</Text>
            </View>
            <Pressable
              style={({ pressed }) => [styles.logoutBtn, pressed && styles.ctaPressed]}
              onPress={onLogout}
              accessibilityLabel="Log out"
            >
              <Ionicons name="log-out-outline" size={15} color="#FFFFFF" />
              <Text style={styles.logoutText}>Logout</Text>
            </Pressable>
          </View>
        </View>

        {/* Crisp Floating Date Picker inside Banner */}
        <View style={styles.dateBar}>
          <Pressable
            style={styles.dateArrow}
            onPress={() => onChangeDate(shiftIsoDate(selectedDate, -1))}
            hitSlop={8}
          >
            <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
          </Pressable>
          <Pressable onPress={() => onChangeDate(todayIso)}>
            <Text style={styles.dateLabel}>
              {isToday ? '📅 Today' : `📅 ${formatFriendlyDate(selectedDate)}`}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.dateArrow, isToday && styles.disabledArrow]}
            disabled={isToday}
            onPress={() => onChangeDate(shiftIsoDate(selectedDate, 1))}
            hitSlop={8}
          >
            <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Hero Multi-Color Gradient Ring + Vibrant Macro Tiles */}
      <View style={[styles.heroCard, SHADOW.card]}>
        <CalorieRing
          intake={progress.intakeCalories}
          target={metabolism.dailyTargetCalories}
          remaining={progress.remainingCalories}
          moodEmoji={dailyMood.emoji}
          moodBadge={dailyMood.badge}
        />

        <Text style={styles.moodMessage}>{dailyMood.message}</Text>

        {/* Color-tinted Macro Mini-Cards */}
        <View style={styles.macrosRow}>
          {macroCards.map((m) => {
            const fillPct = Math.min(100, Math.round((m.value / m.goal) * 100));
            return (
              <View key={m.label} style={[styles.macroTile, { backgroundColor: m.bg }]}>
                <Text style={[styles.macroLabel, { color: m.color }]}>
                  {m.emoji} {m.label}
                </Text>
                <Text style={styles.macroValue}>{m.value}g</Text>
                <View style={styles.macroTrack}>
                  <View
                    style={[
                      styles.macroFill,
                      {
                        width: `${Math.max(fillPct > 0 ? 8 : 0, fillPct)}%`,
                        backgroundColor: m.color,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.macroGoal}>goal {m.goal}g</Text>
              </View>
            );
          })}
        </View>

        {/* Punchy Coral-Orange 1-Photo CTA */}
        <Pressable
          style={({ pressed }) => [styles.primaryCta, SHADOW.cta, pressed && styles.ctaPressed]}
          onPress={onOpenScan}
        >
          <Ionicons name="camera" size={20} color="#FFFFFF" />
          <Text style={styles.primaryCtaText}>Snap 1 Photo to Log Meal</Text>
        </Pressable>
      </View>

      {/* Fun 7-Day Progress Bars, Streak Flame & Goal Weight Journey */}
      <GoalProgressTracker
        weekly={weeklyProgress}
        journey={weightJourney}
        unitSystem={unitSystem}
      />

      {/* Colorful BMR, TDEE, Deficit & Time to Goal Weight */}
      <DeficitBanner
        metabolism={metabolism}
        progress={progress}
        projection={projection}
        rollingAvgDeficit={rollingAvgDeficit}
        unitSystem={unitSystem}
      />

      {/* Meals List */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          🍽️ {isToday ? "Today's Meals" : `Meals (${formatFriendlyDate(selectedDate)})`}
        </Text>
        <View style={styles.countPill}>
          <Text style={styles.sectionCount}>{mealsForDay.length} logged</Text>
        </View>
      </View>

      {mealsForDay.length === 0 ? (
        <Pressable
          style={({ pressed }) => [styles.emptyCard, pressed && styles.ctaPressed]}
          onPress={onOpenScan}
        >
          <Text style={styles.emptyEmoji}>📸✨</Text>
          <Text style={styles.emptyTitle}>Snap your first meal!</Text>
          <Text style={styles.emptyBody}>
            Tap here to track calories with 1 photo or instant 0-token USDA search.
          </Text>
        </Pressable>
      ) : (
        mealsForDay.map((meal) => (
          <View key={meal.id} style={[styles.mealCard, SHADOW.card]}>
            <View style={styles.mealTop}>
              {meal.photoUri ? (
                <Image source={{ uri: meal.photoUri }} style={styles.thumb} />
              ) : (
                <View style={styles.thumbPlaceholder}>
                  <Text style={styles.thumbEmoji}>{MEAL_EMOJI[meal.mealType]}</Text>
                </View>
              )}

              <View style={styles.mealInfo}>
                <Text style={styles.mealTitle} numberOfLines={1}>
                  {meal.title}
                </Text>
                <Text style={styles.mealSub}>
                  {MEAL_EMOJI[meal.mealType]} {meal.mealType.toUpperCase()} • P{' '}
                  {meal.totalMacros.proteinG}g · C {meal.totalMacros.carbsG}g · F{' '}
                  {meal.totalMacros.fatG}g
                </Text>
                <View style={styles.metaBadges}>
                  <View style={styles.usdaPill}>
                    <Text style={styles.usdaPillText}>
                      {Math.round(meal.groundedRatio * 100)}% USDA
                    </Text>
                  </View>
                  <View style={styles.tokenPill}>
                    <Text style={styles.tokenPillText}>
                      {meal.tokensUsed === 0 ? '⚡ 0 tokens' : `~${meal.tokensUsed} tok`}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.mealRight}>
                <Text style={styles.mealKcal}>{meal.totalCalories}</Text>
                <Text style={styles.mealKcalUnit}>kcal</Text>
                <Pressable onPress={() => onDeleteMeal(meal.id)} hitSlop={8}>
                  <Ionicons
                    name="trash-outline"
                    size={16}
                    color={COLORS.danger}
                    style={{ marginTop: 6 }}
                  />
                </Pressable>
              </View>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: 14,
    paddingBottom: 32,
    gap: 14,
  },
  topBanner: {
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    padding: 16,
    gap: 12,
  },
  bannerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  brandGroup: {
    flex: 1,
  },
  brand: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  greeting: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D1FAE5',
    marginTop: 1,
  },
  bannerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  streakBadge: {
    backgroundColor: COLORS.coral,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  streakBadgeText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  dateArrow: {
    padding: 4,
  },
  disabledArrow: {
    opacity: 0.35,
  },
  dateLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  moodMessage: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 10,
  },
  macrosRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    marginTop: 14,
  },
  macroTile: {
    flex: 1,
    borderRadius: 14,
    padding: 10,
    gap: 4,
  },
  macroLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  macroValue: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
  },
  macroTrack: {
    height: 7,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.85)',
    overflow: 'hidden',
  },
  macroFill: {
    height: '100%',
    borderRadius: 99,
  },
  macroGoal: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '700',
  },
  primaryCta: {
    marginTop: 14,
    width: '100%',
    backgroundColor: COLORS.coral,
    borderRadius: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  primaryCtaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
  },
  countPill: {
    backgroundColor: COLORS.indigoSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
  },
  sectionCount: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.indigoDark,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.coralBorder,
    borderStyle: 'dashed',
  },
  emptyEmoji: {
    fontSize: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 8,
  },
  emptyBody: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 19,
  },
  mealCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mealTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceSubtle,
  },
  thumbPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbEmoji: {
    fontSize: 26,
  },
  mealInfo: {
    flex: 1,
  },
  mealTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  mealSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  metaBadges: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  usdaPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  usdaPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  tokenPill: {
    backgroundColor: COLORS.indigoLighter,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  tokenPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.indigoDark,
  },
  mealRight: {
    alignItems: 'flex-end',
  },
  mealKcal: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  mealKcalUnit: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontWeight: '700',
    marginTop: -2,
  },
});
