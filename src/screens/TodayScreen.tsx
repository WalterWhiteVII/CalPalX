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
}) => {
  const todayIso = formatIsoDate(new Date());
  const isToday = selectedDate === todayIso;

  // Lightweight macro targets (30% protein, 40% carbs, 30% fat of daily target)
  const proteinGoalG = Math.max(60, Math.round((metabolism.dailyTargetCalories * 0.3) / 4));
  const carbsGoalG = Math.max(80, Math.round((metabolism.dailyTargetCalories * 0.4) / 4));
  const fatGoalG = Math.max(35, Math.round((metabolism.dailyTargetCalories * 0.3) / 9));

  const macroBars = [
    {
      label: 'Protein',
      value: progress.macros.proteinG,
      goal: proteinGoalG,
      color: COLORS.protein,
    },
    {
      label: 'Carbs',
      value: progress.macros.carbsG,
      goal: carbsGoalG,
      color: COLORS.carbs,
    },
    {
      label: 'Fat',
      value: progress.macros.fatG,
      goal: fatGoalG,
      color: COLORS.fat,
    },
  ];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header + Date Selector */}
      <View style={styles.header}>
        <View>
          <View style={styles.brandRow}>
            <Text style={styles.brand}>CalPalX</Text>
            {weeklyProgress.streakDays > 0 && (
              <View style={styles.miniStreak}>
                <Text style={styles.miniStreakText}>🔥 {weeklyProgress.streakDays}</Text>
              </View>
            )}
          </View>
          <Text style={styles.tagline}>1-photo tracking · USDA grounded</Text>
        </View>

        <View style={styles.datePicker}>
          <Pressable
            style={styles.dateArrow}
            onPress={() => onChangeDate(shiftIsoDate(selectedDate, -1))}
            hitSlop={8}
          >
            <Ionicons name="chevron-back" size={18} color={COLORS.text} />
          </Pressable>
          <Pressable onPress={() => onChangeDate(todayIso)}>
            <Text style={styles.dateLabel}>
              {isToday ? 'Today' : formatFriendlyDate(selectedDate)}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.dateArrow, isToday && styles.disabledArrow]}
            disabled={isToday}
            onPress={() => onChangeDate(shiftIsoDate(selectedDate, 1))}
            hitSlop={8}
          >
            <Ionicons
              name="chevron-forward"
              size={18}
              color={isToday ? COLORS.textMuted : COLORS.text}
            />
          </Pressable>
        </View>
      </View>

      {/* Hero Gradient Ring + Dynamic Mood + Macro Fill Bars */}
      <View style={[styles.heroCard, SHADOW.card]}>
        <CalorieRing
          intake={progress.intakeCalories}
          target={metabolism.dailyTargetCalories}
          remaining={progress.remainingCalories}
          moodEmoji={dailyMood.emoji}
          moodBadge={dailyMood.badge}
        />

        <Text style={styles.moodMessage}>{dailyMood.message}</Text>

        <View style={styles.macrosRow}>
          {macroBars.map((m) => {
            const fillPct = Math.min(100, Math.round((m.value / m.goal) * 100));
            return (
              <View key={m.label} style={styles.macroCol}>
                <View style={styles.macroTopRow}>
                  <Text style={styles.macroLabel}>{m.label}</Text>
                  <Text style={styles.macroValue}>{m.value}g</Text>
                </View>
                <View style={styles.macroTrack}>
                  <View
                    style={[
                      styles.macroFill,
                      { width: `${Math.max(fillPct > 0 ? 6 : 0, fillPct)}%`, backgroundColor: m.color },
                    ]}
                  />
                </View>
                <Text style={styles.macroGoal}>/ {m.goal}g</Text>
              </View>
            );
          })}
        </View>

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

      {/* BMR, TDEE, Deficit & Time to Goal Weight */}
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
          {isToday ? "Today's Meals" : `Meals (${formatFriendlyDate(selectedDate)})`}
        </Text>
        <Text style={styles.sectionCount}>{mealsForDay.length} logged</Text>
      </View>

      {mealsForDay.length === 0 ? (
        <Pressable
          style={({ pressed }) => [styles.emptyCard, pressed && styles.ctaPressed]}
          onPress={onOpenScan}
        >
          <Text style={styles.emptyEmoji}>📸</Text>
          <Text style={styles.emptyTitle}>Ready for your first meal?</Text>
          <Text style={styles.emptyBody}>
            Tap here to snap 1 photo or use instant 0-token USDA search.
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
                  {MEAL_EMOJI[meal.mealType]} {meal.mealType.toUpperCase()} • {meal.items.length} item
                  {meal.items.length === 1 ? '' : 's'} • P {meal.totalMacros.proteinG}g · C{' '}
                  {meal.totalMacros.carbsG}g · F {meal.totalMacros.fatG}g
                </Text>
                <View style={styles.metaBadges}>
                  <View style={styles.usdaPill}>
                    <Text style={styles.usdaPillText}>
                      {Math.round(meal.groundedRatio * 100)}% USDA/OFF
                    </Text>
                  </View>
                  <View style={styles.tokenPill}>
                    <Text style={styles.tokenPillText}>
                      {meal.tokensUsed === 0 ? '0 tokens' : `~${meal.tokensUsed} tok`}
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
                    color={COLORS.textMuted}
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
    padding: 16,
    paddingBottom: 32,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brand: {
    fontSize: 25,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -0.7,
  },
  miniStreak: {
    backgroundColor: COLORS.coralSoft,
    borderWidth: 1,
    borderColor: COLORS.coralBorder,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  miniStreakText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#C2410C',
  },
  tagline: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  datePicker: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 6,
    paddingVertical: 5,
    gap: 6,
  },
  dateArrow: {
    padding: 4,
  },
  disabledArrow: {
    opacity: 0.35,
  },
  dateLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    minWidth: 58,
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  moodMessage: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 10,
  },
  macrosRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  macroCol: {
    flex: 1,
    gap: 4,
  },
  macroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  macroLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  macroValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  macroTrack: {
    height: 7,
    borderRadius: 99,
    backgroundColor: COLORS.surfaceSubtle,
    overflow: 'hidden',
  },
  macroFill: {
    height: '100%',
    borderRadius: 99,
  },
  macroGoal: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  primaryCta: {
    marginTop: 16,
    width: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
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
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderStyle: 'dashed',
  },
  emptyEmoji: {
    fontSize: 30,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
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
    borderRadius: 16,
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
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
  },
  thumbPlaceholder: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbEmoji: {
    fontSize: 24,
  },
  mealInfo: {
    flex: 1,
  },
  mealTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  mealSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  metaBadges: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  usdaPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  usdaPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  tokenPill: {
    backgroundColor: COLORS.surfaceSubtle,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tokenPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  mealRight: {
    alignItems: 'flex-end',
  },
  mealKcal: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  mealKcalUnit: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: -2,
  },
});
