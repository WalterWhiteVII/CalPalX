import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';
import { NutritionSource, ScannedFoodItem } from '../types';

interface FoodItemRowProps {
  item: ScannedFoodItem;
  onChangeGrams: (newGrams: number) => void;
  onRemove: () => void;
}

const SOURCE_BADGES: Record<NutritionSource, { label: string; bg: string; color: string }> = {
  usda_local: { label: 'USDA', bg: COLORS.primarySoft, color: COLORS.primaryDark },
  usda_fdc: { label: 'USDA FDC', bg: COLORS.primarySoft, color: COLORS.primaryDark },
  open_food_facts: { label: 'OpenFoodFacts', bg: COLORS.infoSoft, color: COLORS.info },
  llm_fallback: { label: 'AI Est.', bg: COLORS.amberSoft, color: COLORS.amber },
};

export const FoodItemRow: React.FC<FoodItemRowProps> = ({
  item,
  onChangeGrams,
  onRemove,
}) => {
  const badge = SOURCE_BADGES[item.source];
  const step = item.grams <= 30 ? 5 : 15;

  return (
    <View style={styles.row}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <View style={styles.badges}>
            <View style={[styles.badge, { backgroundColor: badge.bg }]}>
              <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
            </View>
            {item.isHiddenCalorie && (
              <View style={[styles.badge, { backgroundColor: COLORS.amberSoft }]}>
                <Text style={[styles.badgeText, { color: COLORS.amber }]}>Hidden Oil/Sauce</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.kcalWrap}>
          <Text style={styles.kcal}>{item.calories} kcal</Text>
          <Pressable onPress={onRemove} hitSlop={8}>
            <Text style={styles.remove}>Remove</Text>
          </Pressable>
        </View>
      </View>

      <Text style={styles.matched} numberOfLines={1}>
        {item.matchedName} • P {item.macros.proteinG}g · C {item.macros.carbsG}g · F {item.macros.fatG}g
      </Text>

      <View style={styles.controls}>
        <View style={styles.stepper}>
          <Pressable
            style={styles.stepBtn}
            onPress={() => onChangeGrams(Math.max(0, item.grams - step))}
          >
            <Text style={styles.stepBtnText}>−</Text>
          </Pressable>
          <Text style={styles.gramsText}>{item.grams} g</Text>
          <Pressable
            style={styles.stepBtn}
            onPress={() => onChangeGrams(item.grams + step)}
          >
            <Text style={styles.stepBtnText}>+</Text>
          </Pressable>
        </View>

        <View style={styles.multipliers}>
          {[0.5, 1.5].map((mult) => (
            <Pressable
              key={mult}
              style={styles.multChip}
              onPress={() => onChangeGrams(Math.max(1, Math.round(item.grams * mult)))}
            >
              <Text style={styles.multText}>{mult}×</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleWrap: {
    flex: 1,
    paddingRight: 8,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    textTransform: 'capitalize',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  badge: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  kcalWrap: {
    alignItems: 'flex-end',
  },
  kcal: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  remove: {
    fontSize: 11,
    color: COLORS.danger,
    marginTop: 2,
    fontWeight: '600',
  },
  matched: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  controls: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 10,
    padding: 3,
  },
  stepBtn: {
    width: 30,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stepBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  gramsText: {
    minWidth: 58,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  multipliers: {
    flexDirection: 'row',
    gap: 6,
  },
  multChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceSubtle,
  },
  multText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
});
