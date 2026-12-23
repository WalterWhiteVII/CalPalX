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
      <Text style={styles.sectionHeading}>⚡ Metabolism & Daily Deficit</Text>

      {/* 3 Colorful Jewel-Tinted Stat Tiles */}
      <View style={styles.tilesRow}>
        <View style={[styles.tile, styles.tileBmr]}>
          <Text style={[styles.tileLabel, { color: COLORS.indigoDark }]}>BMR</Text>
          <Text style={[styles.tileVal, { color: COLORS.indigoDark }]}>
            {metabolism.bmr.toLocaleString()}
          </Text>
          <Text style={styles.tileHint}>rest burn</Text>
        </View>

        <View style={[styles.tile, styles.tileTdee]}>
          <Text style={[styles.tileLabel, { color: COLORS.sky }]}>TDEE</Text>
          <Text style={[styles.tileVal, { color: COLORS.sky }]}>
            {metabolism.tdee.toLocaleString()}
          </Text>
          <Text style={styles.tileHint}>daily burn</Text>
        </View>

        <View
          style={[
            styles.tile,
            isInDeficit ? styles.tileDeficit : styles.tileSurplus,
          ]}
        >
          <Text
            style={[
              styles.tileLabel,
              { color: isInDeficit ? COLORS.primaryDark : COLORS.danger },
            ]}
          >
            {isInDeficit ? 'DEFICIT' : 'SURPLUS'}
          </Text>
          <Text
            style={[
              styles.tileVal,
              { color: isInDeficit ? COLORS.primaryDark : COLORS.danger },
            ]}
          >
            {isInDeficit ? '-' : '+'}
            {Math.abs(progress.deficitVsTdee).toLocaleString()}
          </Text>
          <Text style={styles.tileHint}>vs TDEE</Text>
        </View>
      </View>

      {/* BMR Comparison Pill */}
      <View style={[styles.bmrBar, aboveBmr && progress.intakeCalories > 0 && styles.bmrBarSafe]}>
        <Text style={styles.bmrBarText}>
          {progress.intakeCalories === 0
            ? `💡 Log meals to compare against your ${metabolism.bmr.toLocaleString()} kcal BMR`
            : aboveBmr
              ? `✅ +${progress.deltaVsBmr.toLocaleString()} kcal above BMR — healthy & sustainable`
              : `⏳ ${Math.abs(progress.deltaVsBmr).toLocaleString()} kcal below BMR so far today`}
        </Text>
      </View>

      {/* Vibrant Time-to-Goal Weight Banner */}
      <View style={styles.goalFooter}>
        <View style={styles.goalLeft}>
          <Text style={styles.goalTitle}>🏁 Time to Goal Weight</Text>
          <Text style={styles.goalSub}>
            {projection.direction === 'maintain'
              ? 'At your target weight!'
              : `${formatWeight(projection.weightDeltaKg, unitSystem)} to ${projection.direction}`}
            {rollingAvgDeficit
              ? ` • ${rollingAvgDeficit.daysLogged}d avg: ${
                  rollingAvgDeficit.avgDeficit >= 0 ? '-' : '+'
                }${Math.abs(rollingAvgDeficit.avgDeficit)} kcal/d`
              : ''}
          </Text>
        </View>

        <View style={styles.goalBadge}>
          {projection.estimatedDays !== null && projection.estimatedGoalDate ? (
            <>
              <Text style={styles.goalEta}>
                {projection.estimatedDays === 0 ? '🎉 Done!' : `${projection.estimatedWeeks} wks`}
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
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
  },
  tilesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tile: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
  },
  tileBmr: {
    backgroundColor: COLORS.indigoLighter,
    borderColor: COLORS.indigoBorder,
  },
  tileTdee: {
    backgroundColor: COLORS.skySoft,
    borderColor: COLORS.skyBorder,
  },
  tileDeficit: {
    backgroundColor: COLORS.primaryLighter,
    borderColor: COLORS.primaryBorder,
  },
  tileSurplus: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.dangerBorder,
  },
  tileLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  tileVal: {
    fontSize: 20,
    fontWeight: '900',
    marginTop: 2,
  },
  tileHint: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  bmrBar: {
    backgroundColor: COLORS.amberLighter,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bmrBarSafe: {
    backgroundColor: COLORS.primaryLighter,
    borderColor: COLORS.primaryBorder,
  },
  bmrBarText: {
    fontSize: 12,
    color: COLORS.text,
    textAlign: 'center',
    fontWeight: '600',
  },
  goalFooter: {
    backgroundColor: COLORS.indigoDark,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  goalLeft: {
    flex: 1,
  },
  goalTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  goalSub: {
    fontSize: 11,
    color: '#E0E7FF',
    marginTop: 2,
    fontWeight: '600',
  },
  goalBadge: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 6,
    alignItems: 'flex-end',
  },
  goalEta: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  goalDate: {
    fontSize: 10,
    color: '#C7D2FE',
    fontWeight: '700',
    marginTop: 1,
  },
  goalPaused: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FDE68A',
  },
});
