import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatWeight } from '../core/metabolism';
import { WeeklyProgressSummary, WeightJourney } from '../core/progress';
import { COLORS, SHADOW } from '../theme/colors';
import { UnitSystem } from '../types';

interface GoalProgressTrackerProps {
  weekly: WeeklyProgressSummary;
  journey: WeightJourney;
  unitSystem: UnitSystem;
}

const MAX_BAR_HEIGHT = 68;

export const GoalProgressTracker: React.FC<GoalProgressTrackerProps> = React.memo(
  ({ weekly, journey, unitSystem }) => {
    const pct = Math.max(0, Math.min(100, journey.percentComplete));
    const markerLeftPct = Math.max(7, Math.min(93, pct));

    return (
      <View style={[styles.card, SHADOW.card]}>
        {/* Sunny Warm Header Strip */}
        <View style={styles.headerBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>🏆 Weekly Streak & Progress</Text>
            <Text style={styles.subtitle}>
              {weekly.daysOnTarget} of 7 days nailed your target this week
            </Text>
          </View>

          <View
            style={[
              styles.streakPill,
              weekly.streakDays > 0 ? styles.streakActive : styles.streakIdle,
            ]}
          >
            <Text style={styles.streakEmoji}>{weekly.streakDays > 0 ? '🔥' : '🌟'}</Text>
            <Text style={styles.streakText}>{weekly.streakDays}d</Text>
          </View>
        </View>

        {/* Colorful 7-Day Calorie Bar Chart */}
        <View style={styles.chartWrap}>
          <View style={styles.targetLine} pointerEvents="none">
            <Text style={styles.targetLineTag}>Goal Line</Text>
          </View>

          <View style={styles.barsRow}>
            {weekly.days.map((day) => {
              const barHeight =
                day.status === 'empty'
                  ? 10
                  : Math.max(16, Math.round((day.ratio / 1.25) * MAX_BAR_HEIGHT));
              const barColor =
                day.status === 'on_track'
                  ? COLORS.primaryBright
                  : day.status === 'over'
                    ? COLORS.coral
                    : COLORS.indigoSoft;

              return (
                <View key={day.date} style={styles.barCol}>
                  <Text style={styles.barStatusIcon}>
                    {day.status === 'on_track' ? '✓' : day.status === 'over' ? '!' : ' '}
                  </Text>
                  <View style={styles.barSlot}>
                    <View
                      style={[
                        styles.barFill,
                        { height: barHeight, backgroundColor: barColor },
                        day.isToday && styles.barTodayRing,
                      ]}
                    />
                  </View>
                  <View style={[styles.dayBadge, day.isToday && styles.dayBadgeToday]}>
                    <Text style={[styles.dayLabel, day.isToday && styles.dayLabelToday]}>
                      {day.dayLabel}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Vibrant Goal Weight Journey Track */}
        <View style={styles.journeyCard}>
          <View style={styles.journeyHeader}>
            <Text style={styles.journeyTitle}>🚀 Goal Weight Journey</Text>
            <View style={styles.pctBadge}>
              <Text style={styles.pctBadgeText}>{pct}% crushed</Text>
            </View>
          </View>

          <View style={styles.trackOuter}>
            <View style={styles.trackBg}>
              <View style={[styles.trackFill, { width: `${Math.max(6, pct)}%` }]} />
            </View>
            <View style={[styles.milestoneDot, { left: '25%' }]} />
            <View style={[styles.milestoneDot, { left: '50%' }]} />
            <View style={[styles.milestoneDot, { left: '75%' }]} />
            <View style={[styles.runnerBadge, { left: `${markerLeftPct}%` }]}>
              <Text style={styles.runnerEmoji}>🏃</Text>
            </View>
          </View>

          <View style={styles.journeyLabels}>
            <View>
              <Text style={styles.jLabel}>Start</Text>
              <Text style={styles.jValue}>
                {formatWeight(journey.startWeightKg, unitSystem)}
              </Text>
            </View>

            <View style={styles.jCenter}>
              <Text style={styles.jLabel}>Current</Text>
              <Text style={[styles.jValue, { color: COLORS.primaryDark }]}>
                {formatWeight(journey.currentWeightKg, unitSystem)}
              </Text>
            </View>

            <View style={styles.jRight}>
              <Text style={styles.jLabel}>Goal 🎯</Text>
              <Text style={[styles.jValue, { color: COLORS.indigoDark }]}>
                {formatWeight(journey.goalWeightKg, unitSystem)}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.coralBorder,
    gap: 14,
  },
  headerBanner: {
    backgroundColor: COLORS.coralLighter,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '900',
    color: '#9A3412',
  },
  subtitle: {
    fontSize: 11,
    color: '#C2410C',
    fontWeight: '600',
    marginTop: 2,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 99,
  },
  streakActive: {
    backgroundColor: COLORS.coral,
  },
  streakIdle: {
    backgroundColor: COLORS.indigo,
  },
  streakEmoji: {
    fontSize: 13,
  },
  streakText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  chartWrap: {
    position: 'relative',
    paddingTop: 18,
  },
  targetLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 18 + 16 + Math.round(MAX_BAR_HEIGHT * (1 - 1 / 1.25)),
    borderTopWidth: 1.5,
    borderTopColor: COLORS.primaryBright,
    borderStyle: 'dashed',
    alignItems: 'flex-end',
  },
  targetLineTag: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.primaryDark,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    marginTop: -9,
  },
  barsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 2,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  barStatusIcon: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.primary,
    height: 12,
  },
  barSlot: {
    height: MAX_BAR_HEIGHT,
    justifyContent: 'flex-end',
    alignItems: 'center',
    width: '100%',
  },
  barFill: {
    width: 24,
    borderRadius: 10,
  },
  barTodayRing: {
    borderWidth: 2.5,
    borderColor: COLORS.indigoDark,
  },
  dayBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBadgeToday: {
    backgroundColor: COLORS.indigoDark,
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  dayLabelToday: {
    color: '#FFFFFF',
  },
  journeyCard: {
    backgroundColor: COLORS.primaryLighter,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  journeyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  journeyTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  pctBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
  },
  pctBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  trackOuter: {
    position: 'relative',
    height: 24,
    justifyContent: 'center',
  },
  trackBg: {
    height: 12,
    borderRadius: 99,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: COLORS.primaryBright,
  },
  milestoneDot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.indigo,
    opacity: 0.4,
    marginLeft: -3,
  },
  runnerBadge: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -12,
  },
  runnerEmoji: {
    fontSize: 12,
  },
  journeyLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  jCenter: {
    alignItems: 'center',
  },
  jRight: {
    alignItems: 'flex-end',
  },
  jLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  jValue: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 1,
  },
});
