import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS } from '../theme/colors';

interface CalorieRingProps {
  intake: number;
  target: number;
  remaining: number;
  moodEmoji?: string;
  moodBadge?: string;
  size?: number;
}

export const CalorieRing: React.FC<CalorieRingProps> = React.memo(
  ({ intake, target, remaining, moodEmoji = '✨', moodBadge, size = 184 }) => {
    const strokeWidth = 15;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const clampedRatio = Math.max(0, Math.min(1, target > 0 ? intake / target : 0));
    const strokeDashoffset = circumference * (1 - clampedRatio);
    const isOver = remaining < 0;
    const pct = Math.min(999, Math.round((target > 0 ? intake / target : 0) * 100));

    return (
      <View style={[styles.container, { width: size, height: size }]}>
        <Svg width={size} height={size} style={styles.svg}>
          <Defs>
            <LinearGradient id="calRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop
                offset="0%"
                stopColor={isOver ? COLORS.coral : COLORS.primaryBright}
              />
              <Stop
                offset="100%"
                stopColor={isOver ? COLORS.danger : COLORS.primaryTeal}
              />
            </LinearGradient>
          </Defs>

          {/* Soft track */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={COLORS.surfaceSubtle}
            strokeWidth={strokeWidth}
            fill="none"
          />

          {/* Vibrant gradient progress arc */}
          {clampedRatio > 0 && (
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="url(#calRingGrad)"
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          )}
        </Svg>

        <View style={styles.center}>
          {moodBadge && (
            <View style={[styles.moodPill, isOver && styles.moodPillOver]}>
              <Text style={[styles.moodText, isOver && styles.moodTextOver]}>
                {moodEmoji} {moodBadge}
              </Text>
            </View>
          )}
          <Text style={[styles.bigNum, isOver && styles.overText]}>
            {Math.abs(remaining).toLocaleString()}
          </Text>
          <Text style={styles.label}>{isOver ? 'kcal over' : 'kcal left'}</Text>
          <Text style={styles.sub}>
            {intake.toLocaleString()} / {target.toLocaleString()} ({pct}%)
          </Text>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    position: 'absolute',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  moodPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 99,
    marginBottom: 4,
  },
  moodPillOver: {
    backgroundColor: COLORS.dangerSoft,
  },
  moodText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  moodTextOver: {
    color: COLORS.danger,
  },
  bigNum: {
    fontSize: 33,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -1,
  },
  overText: {
    color: COLORS.danger,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 0,
  },
  sub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 3,
    fontWeight: '600',
  },
});
