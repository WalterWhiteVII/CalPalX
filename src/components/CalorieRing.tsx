import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { COLORS } from '../theme/colors';

interface CalorieRingProps {
  intake: number;
  target: number;
  remaining: number;
  size?: number;
}

export const CalorieRing: React.FC<CalorieRingProps> = ({
  intake,
  target,
  remaining,
  size = 168,
}) => {
  const strokeWidth = 13;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedRatio = Math.max(0, Math.min(1, target > 0 ? intake / target : 0));
  const strokeDashoffset = circumference * (1 - clampedRatio);
  const isOver = remaining < 0;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.svg}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={COLORS.surfaceSubtle}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={isOver ? COLORS.danger : COLORS.primary}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>

      <View style={styles.center}>
        <Text style={[styles.bigNum, isOver && styles.overText]}>
          {Math.abs(remaining).toLocaleString()}
        </Text>
        <Text style={styles.label}>{isOver ? 'kcal over' : 'kcal left'}</Text>
        <Text style={styles.sub}>
          {intake.toLocaleString()} / {target.toLocaleString()}
        </Text>
      </View>
    </View>
  );
};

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
  },
  bigNum: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.8,
  },
  overText: {
    color: COLORS.danger,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  sub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 4,
  },
});
