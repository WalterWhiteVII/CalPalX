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
import { formatFriendlyDate, formatIsoDate } from '../core/metabolism';
import { COLORS, SHADOW } from '../theme/colors';
import {
  DailyProgress,
  GoalProjection,
  MealEntry,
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
  rollingAvgDeficit: { avgDeficit: number; daysLogged: number } | null;
  unitSystem: UnitSystem;
  onOpenScan: () => void;
  onDeleteMeal: (mealId: string) => void;
}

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
  rollingAvgDeficit,
  unitSystem,
  onOpenScan,
  onDeleteMeal,
}) => {
  const todayIso = formatIsoDate(new Date());
  const isToday = selectedDate === todayIso;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header + Date Selector */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>CalPalX</Text>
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

      {/* Hero Ring + Macros */}
      <View style={[styles.heroCard, SHADOW.card]}>
        <CalorieRing
          intake={progress.intakeCalories}
          target={metabolism.dailyTargetCalories}
          remaining={progress.remainingCalories}
        />

        <View style={styles.macrosRow}>
          <View style={styles.macroPill}>
            <View style={[styles.dot, { backgroundColor: COLORS.protein }]} />
            <View>
              <Text style={styles.macroValue}>{progress.macros.proteinG}g</Text>
              <Text style={styles.macroLabel}>Protein</Text>
            </View>
          </View>

          <View style={styles.macroPill}>
            <View style={[styles.dot, { backgroundColor: COLORS.carbs }]} />
            <View>
              <Text style={styles.macroValue}>{progress.macros.carbsG}g</Text>
              <Text style={styles.macroLabel}>Carbs</Text>
            </View>
          </View>

          <View style={styles.macroPill}>
            <View style={[styles.dot, { backgroundColor: COLORS.fat }]} />
            <View>
              <Text style={styles.macroValue}>{progress.macros.fatG}g</Text>
              <Text style={styles.macroLabel}>Fat</Text>
            </View>
          </View>
        </View>

        <Pressable style={styles.primaryCta} onPress={onOpenScan}>
          <Ionicons name="camera" size={20} color="#FFFFFF" />
          <Text style={styles.primaryCtaText}>Snap 1 Photo to Log Meal</Text>
        </Pressable>
      </View>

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
        <View style={styles.emptyCard}>
          <Ionicons name="restaurant-outline" size={32} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No meals logged yet</Text>
          <Text style={styles.emptyBody}>
            Snap one meal photo or use 0-token USDA search to track your daily deficit.
          </Text>
        </View>
      ) : (
        mealsForDay.map((meal) => (
          <View key={meal.id} style={[styles.mealCard, SHADOW.card]}>
            <View style={styles.mealTop}>
              {meal.photoUri ? (
                <Image source={{ uri: meal.photoUri }} style={styles.thumb} />
              ) : (
                <View style={styles.thumbPlaceholder}>
                  <Ionicons name="nutrition-outline" size={22} color={COLORS.primary} />
                </View>
              )}

              <View style={styles.mealInfo}>
                <Text style={styles.mealTitle} numberOfLines={1}>
                  {meal.title}
                </Text>
                <Text style={styles.mealSub}>
                  {meal.mealType.toUpperCase()} • {meal.items.length} item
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
  brand: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -0.6,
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
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  macrosRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  macroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  macroValue: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  macroLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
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
    borderRadius: 16,
    padding: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 10,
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
