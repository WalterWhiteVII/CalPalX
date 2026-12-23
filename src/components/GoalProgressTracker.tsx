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

const MAX_BAR_HEIGHT = 64;

export const GoalProgressTracker: React.FC<GoalProgressTrackerProps> = React.memo(
  ({ weekly, journey, unitSystem }) => {
    const pct = Math.max(0, Math.min(100, journey.percentComplete));
    // Position marker nicely between 6% and 94% so it never clips edges
    const markerLeftPct = Math.max(6, Math.min(94, pct));

    return (
      <View style={[styles.card, SHADOW.card]}>
        {/* Header Row: Title + Live Streak Flame Pill */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Progress & Streak</Text>
            <Text style={styles.subtitle}>
              {weekly.daysOnTarget}/7 days on deficit target this week
            </Text>
          </View>

          <View
            style={[
              styles.streakPill,
              weekly.streakDays > 0 ? styles.streakActive : styles.streakIdle,
            ]}
          >
            <Text style={styles.streakEmoji}>{weekly.streakDays > 0 ? '🔥' : '✨'}</Text>
            <Text
              style={[
                styles.streakText,
                weekly.streakDays > 0 ? styles.streakTextActive : styles.streakTextIdle,
              ]}
            >
              {weekly.streakDays}d streak
            </Text>
          </View>
        </View>

        {/* Lightweight 7-Day Vertical Bar Chart */}
        <View style={styles.chartWrap}>
          {/* Dashed daily target guide line (at ~80% of chart height = 1.0x target) */}
          <View style={styles.targetLine} pointerEvents="none">
            <Text style={styles.targetLineTag}>Target</Text>
          </View>

          <View style={styles.barsRow}>
            {weekly.days.map((day) => {
              const barHeight =
                day.status === 'empty'
                  ? 8
                  : Math.max(12, Math.round((day.ratio / 1.25) * MAX_BAR_HEIGHT));
              const barColor =
                day.status === 'on_track'
                  ? COLORS.primaryBright
                  : day.status === 'over'
                    ? COLORS.coral
                    : COLORS.surfaceSubtle;

              return (
                <View key={day.date} style={styles.barCol}>
                  <View style={styles.barSlot}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: barHeight,
                          backgroundColor: barColor,
                        },
                        day.isToday && styles.barTodayRing,
                      ]}
                    />
                  </View>
                  <Text style={[styles.dayLabel, day.isToday && styles.dayLabelToday]}>
                    {day.dayLabel}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Goal Weight Journey Bar */}
        <View style={styles.journeySection}>
          <View style={styles.journeyHeader}>
            <Text style={styles.journeyTitle}>🎯 Goal Weight Journey</Text>
            <View style={styles.pctBadge}>
              <Text style={styles.pctBadgeText}>{pct}% there</Text>
            </View>
          </View>

          <View style={styles.trackOuter}>
            <View style={styles.trackBg}>
              <View style={[styles.trackFill, { width: `${Math.max(4, pct)}%` }]} />
            </View>
            {/* Milestone dots at 25%, 50%, 75% */}
            <View style={[styles.milestoneDot, { left: '25%' }]} />
            <View style={[styles.milestoneDot, { left: '50%' }]} />
            <View style={[styles.milestoneDot, { left: '75%' }]} />
            {/* Moving progress runner badge */}
            <View style={[styles.runnerDot, { left: `${markerLeftPct}%` }]} />
          </View>

          <View style={styles.journeyLabels}>
            <View>
              <Text style={styles.jLabel}>Start</Text>
              <Text style={styles.jValue}>
                {formatWeight(journey.startWeightKg, unitSystem)}
              </Text>
            </View>

            <View style={styles.jCenter}>
              <Text style={styles.jLabel}>Now</Text>
              <Text style={[styles.jValue, { color: COLORS.primaryDark }]}>
                {formatWeight(journey.currentWeightKg, unitSystem)}
              </Text>
            </View>

            <View style={styles.jRight}>
              <Text style={styles.jLabel}>Goal</Text>
              <Text style={styles.jValue}>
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
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  streakActive: {
    backgroundColor: COLORS.coralSoft,
    borderColor: COLORS.coralBorder,
  },
  streakIdle: {
    backgroundColor: COLORS.indigoSoft,
    borderColor: COLORS.indigoBorder,
  },
  streakEmoji: {
    fontSize: 13,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '800',
  },
  streakTextActive: {
    color: '#C2410C',
  },
  streakTextIdle: {
    color: COLORS.indigo,
  },
  chartWrap: {
    position: 'relative',
    paddingTop: 10,
  },
  targetLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 10 + Math.round(MAX_BAR_HEIGHT * (1 - 1 / 1.25)),
    borderTopWidth: 1,
    borderTopColor: COLORS.primaryBorder,
    borderStyle: 'dashed',
    alignItems: 'flex-end',
  },
  targetLineTag: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.primary,
    backgroundColor: COLORS.surface,
    paddingLeft: 4,
    marginTop: -7,
  },
  barsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 4,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  barSlot: {
    height: MAX_BAR_HEIGHT,
    justifyContent: 'flex-end',
    alignItems: 'center',
    width: '100%',
  },
  barFill: {
    width: 22,
    borderRadius: 8,
  },
  barTodayRing: {
    borderWidth: 2,
    borderColor: COLORS.text,
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  dayLabelToday: {
    color: COLORS.text,
    fontWeight: '900',
  },
  journeySection: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
  },
  journeyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  journeyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  pctBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 99,
  },
  pctBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  trackOuter: {
    position: 'relative',
    height: 18,
    justifyContent: 'center',
  },
  trackBg: {
    height: 10,
    borderRadius: 99,
    backgroundColor: COLORS.surfaceSubtle,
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
    backgroundColor: '#FFFFFF',
    opacity: 0.85,
    marginLeft: -3,
  },
  runnerDot: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    marginLeft: -8,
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
    color: COLORS.textMuted,
    textTransform: 'uppercase',
  },
  jValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 1,
  },
});
