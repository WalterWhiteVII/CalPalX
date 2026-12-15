import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatFriendlyDate, formatWeight } from '../core/metabolism';
import { COLORS, SHADOW } from '../theme/colors';
import { DailyProgress, GoalProjection, MetabolismSummary, UnitSystem } from '../types';

interface DeficitBannerProps {
  metabolism: MetabolismSummary;
  progress: DailyProgress;
  projection: GoalProjection;
  rollingAvgDeficit: { avgDeficit: number; daysLogged: number } | null;
  unitSystem: UnitSystem;
}

export const DeficitBanner: React.FC<DeficitBannerProps> = ({
  metabolism,
  progress,
  projection,
  rollingAvgDeficit,
  unitSystem,
}) => {
  const isInDeficit = progress.deficitVsTdee >= 0;
  const aboveBmr = progress.deltaVsBmr >= 0;

  return (
    <View style={[styles.card, SHADOW.card]}>
      {/* Row 1: BMR vs TDEE vs Today's Deficit */}
      <View style={styles.metricsRow}>
        <View style={styles.metricCell}>
          <Text style={styles.metricLabel}>BMR</Text>
          <Text style={styles.metricValue}>{metabolism.bmr.toLocaleString()}</Text>
          <Text style={styles.metricHint}>rest burn</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.metricCell}>
          <Text style={styles.metricLabel}>TDEE</Text>
          <Text style={styles.metricValue}>{metabolism.tdee.toLocaleString()}</Text>
          <Text style={styles.metricHint}>maintenance</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.metricCell}>
          <Text style={styles.metricLabel}>
            {isInDeficit ? 'DEFICIT' : 'SURPLUS'}
          </Text>
          <Text
            style={[
              styles.metricValue,
              { color: isInDeficit ? COLORS.primary : COLORS.danger },
            ]}
          >
            {isInDeficit ? '-' : '+'}
            {Math.abs(progress.deficitVsTdee).toLocaleString()}
          </Text>
          <Text style={styles.metricHint}>vs TDEE today</Text>
        </View>
      </View>

      {/* Row 2: BMR comparison pill */}
      <View style={styles.bmrBar}>
        <Text style={styles.bmrBarText}>
          {progress.intakeCalories === 0
            ? `Log meals to compare against your ${metabolism.bmr.toLocaleString()} kcal BMR`
            : aboveBmr
              ? `Intake is +${progress.deltaVsBmr.toLocaleString()} kcal above BMR (metabolically safe)`
              : `Intake is ${Math.abs(progress.deltaVsBmr).toLocaleString()} kcal below BMR so far today`}
        </Text>
      </View>

      {/* Row 3: Time to Goal Weight */}
      <View style={styles.goalFooter}>
        <View style={styles.goalLeft}>
          <Text style={styles.goalTitle}>Time to Goal Weight</Text>
          <Text style={styles.goalSub}>
            {projection.direction === 'maintain'
              ? 'At goal weight'
              : `${formatWeight(projection.weightDeltaKg, unitSystem)} to ${projection.direction}`}
            {rollingAvgDeficit
              ? ` • ${rollingAvgDeficit.daysLogged}d avg: ${
                  rollingAvgDeficit.avgDeficit >= 0 ? '-' : '+'
                }${Math.abs(rollingAvgDeficit.avgDeficit)} kcal/d`
              : ''}
          </Text>
        </View>

        <View style={styles.goalRight}>
          {projection.estimatedDays !== null && projection.estimatedGoalDate ? (
            <>
              <Text style={styles.goalEta}>
                {projection.estimatedDays === 0
                  ? 'Reached!'
                  : `${projection.estimatedWeeks} wks`}
              </Text>
              <Text style={styles.goalDate}>
                {formatFriendlyDate(projection.estimatedGoalDate)}
              </Text>
            </>
          ) : (
            <Text style={styles.goalPaused}>Adjust deficit</Text>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: 36,
    backgroundColor: COLORS.border,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.6,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  metricHint: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  bmrBar: {
    marginTop: 12,
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bmrBarText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '500',
  },
  goalFooter: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  goalLeft: {
    flex: 1,
    paddingRight: 10,
  },
  goalTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  goalSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  goalRight: {
    alignItems: 'flex-end',
  },
  goalEta: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.primary,
  },
  goalDate: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  goalPaused: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.amber,
  },
});
