import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { computeAdminStats, getUploadQuotaStatus } from '../core/auth';
import { COLORS, SHADOW } from '../theme/colors';
import { UsageEvent, UserAccount } from '../types';

interface AdminScreenProps {
  adminEmail: string;
  accounts: UserAccount[];
  usageEvents: UsageEvent[];
  onResetUserUploads: (email: string) => void;
  onAddUserCredits: (email: string, extraScans: number) => void;
}

function formatShortTime(ts: number): string {
  const dt = new Date(ts);
  return dt.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const AdminScreen: React.FC<AdminScreenProps> = ({
  adminEmail,
  accounts,
  usageEvents,
  onResetUserUploads,
  onAddUserCredits,
}) => {
  const stats = useMemo(() => computeAdminStats(accounts, usageEvents), [accounts, usageEvents]);

  const sortedAccounts = useMemo(
    () => [...accounts].sort((a, b) => b.lastActiveAt - a.lastActiveAt),
    [accounts]
  );

  const recentEvents = useMemo(
    () => [...usageEvents].sort((a, b) => b.timestamp - a.timestamp).slice(0, 20),
    [usageEvents]
  );

  const modelEntries = Object.entries(stats.scansByModel);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Admin Console</Text>
          <Text style={styles.sub}>{adminEmail}</Text>
        </View>
        <View style={styles.adminBadge}>
          <Ionicons name="shield-checkmark" size={14} color={COLORS.info} />
          <Text style={styles.adminBadgeText}>ADMIN</Text>
        </View>
      </View>

      {/* AI Usage Metrics */}
      <View style={[styles.card, SHADOW.card]}>
        <Text style={styles.sectionTitle}>AI Usage & Token Efficiency</Text>
        <View style={styles.kpiGrid}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>AI Photo Scans</Text>
            <Text style={styles.kpiVal}>{stats.totalPhotoScans}</Text>
            <Text style={styles.kpiHint}>
              {stats.failedPhotoScans > 0 ? `${stats.failedPhotoScans} failed` : '0 errors'}
            </Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Total Tokens</Text>
            <Text style={[styles.kpiVal, { color: COLORS.primary }]}>
              {stats.totalTokensUsed.toLocaleString()}
            </Text>
            <Text style={styles.kpiHint}>~{stats.avgTokensPerScan} tok/scan</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>USDA Grounded</Text>
            <Text style={styles.kpiVal}>{Math.round(stats.avgGroundedRatio * 100)}%</Text>
            <Text style={styles.kpiHint}>verified data</Text>
          </View>
        </View>

        {modelEntries.length > 0 && (
          <View style={styles.modelList}>
            <Text style={styles.subHeading}>Usage by Model</Text>
            {modelEntries.map(([model, data]) => (
              <View key={model} style={styles.modelRow}>
                <Text style={styles.modelName} numberOfLines={1}>
                  {model}
                </Text>
                <Text style={styles.modelMeta}>
                  {data.scans} scan{data.scans === 1 ? '' : 's'} • {data.tokens.toLocaleString()} tok
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* App Usage Stats */}
      <View style={[styles.card, SHADOW.card]}>
        <Text style={styles.sectionTitle}>App Usage Overview</Text>
        <View style={styles.kpiGrid}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Users</Text>
            <Text style={styles.kpiVal}>{stats.totalUsers}</Text>
            <Text style={styles.kpiHint}>{stats.activeUsersToday} active today</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Meals Logged</Text>
            <Text style={styles.kpiVal}>{stats.totalMealsLogged}</Text>
            <Text style={styles.kpiHint}>all users</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>At 5/5 Cap</Text>
            <Text
              style={[
                styles.kpiVal,
                stats.usersAtUploadLimit > 0 ? { color: COLORS.amber } : undefined,
              ]}
            >
              {stats.usersAtUploadLimit}
            </Text>
            <Text style={styles.kpiHint}>users maxed</Text>
          </View>
        </View>

        <View style={styles.methodStrip}>
          <Text style={styles.methodItem}>Photo AI: {stats.mealsByMethod.photo}</Text>
          <Text style={styles.methodItem}>0-Tok Search: {stats.mealsByMethod.search}</Text>
          <Text style={styles.methodItem}>Barcode: {stats.mealsByMethod.barcode}</Text>
          <Text style={styles.methodItem}>Demo: {stats.mealsByMethod.demo}</Text>
        </View>
      </View>

      {/* Per-User Accounts & Quota Management */}
      <View style={[styles.card, SHADOW.card]}>
        <Text style={styles.sectionTitle}>Accounts & 5-Upload Quotas</Text>
        {sortedAccounts.map((acc) => {
          const quota = getUploadQuotaStatus(acc);
          return (
            <View key={acc.email} style={styles.userCard}>
              <View style={styles.userTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.userEmail} numberOfLines={1}>
                    {acc.email}
                  </Text>
                  <Text style={styles.userMeta}>
                    {acc.totalMealsLogged} meals • {acc.totalTokensUsed.toLocaleString()} tok •
                    Active {formatShortTime(acc.lastActiveAt)}
                  </Text>
                </View>

                <View
                  style={[
                    styles.rolePill,
                    acc.role === 'admin' ? styles.rolePillAdmin : styles.rolePillUser,
                  ]}
                >
                  <Text
                    style={[
                      styles.rolePillText,
                      acc.role === 'admin' ? styles.rolePillAdminText : styles.rolePillUserText,
                    ]}
                  >
                    {quota.isUnlimited
                      ? `UNLIMITED (${quota.used})`
                      : `${quota.used} / ${quota.limit} uploads`}
                  </Text>
                </View>
              </View>

              {!quota.isUnlimited && (
                <View style={styles.userActions}>
                  <Pressable
                    style={styles.actionChip}
                    onPress={() => onResetUserUploads(acc.email)}
                  >
                    <Text style={styles.actionChipText}>Reset (0/{quota.limit})</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.actionChip, styles.actionChipPrimary]}
                    onPress={() => onAddUserCredits(acc.email, 5)}
                  >
                    <Text style={styles.actionChipPrimaryText}>+5 Scans</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {/* Recent Activity Audit Log */}
      <View style={[styles.card, SHADOW.card]}>
        <Text style={styles.sectionTitle}>Recent Activity Log</Text>
        {recentEvents.length === 0 ? (
          <Text style={styles.emptyLog}>No events recorded yet.</Text>
        ) : (
          recentEvents.map((ev) => (
            <View key={ev.id} style={styles.eventRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.eventTitle}>
                  {ev.type === 'photo_scan'
                    ? `AI Scan: ${ev.mealTitle ?? 'Meal'} (${ev.tokensUsed ?? 0} tok)`
                    : ev.type === 'photo_scan_error'
                      ? `Scan Error: ${ev.errorMessage?.slice(0, 60) ?? 'Failed'}`
                      : ev.type === 'meal_logged'
                        ? `Meal Logged (${ev.sourceMethod ?? 'search'}): ${ev.mealTitle ?? 'Meal'}`
                        : 'User Signed In (OTP)'}
                </Text>
                <Text style={styles.eventSub}>
                  {ev.userEmail} • {formatShortTime(ev.timestamp)}
                  {ev.model ? ` • ${ev.model}` : ''}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>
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
    paddingBottom: 36,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.text,
  },
  sub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.infoSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  adminBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.info,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  kpiBox: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
  },
  kpiVal: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 2,
  },
  kpiHint: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  subHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  modelList: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 6,
  },
  modelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  modelName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  modelMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  methodStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  methodItem: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  userCard: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 11,
    gap: 8,
  },
  userTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  userEmail: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  userMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  rolePill: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  rolePillAdmin: {
    backgroundColor: COLORS.infoSoft,
  },
  rolePillUser: {
    backgroundColor: COLORS.primarySoft,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  rolePillAdminText: {
    color: COLORS.info,
  },
  rolePillUserText: {
    color: COLORS.primaryDark,
  },
  userActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  actionChipPrimary: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primaryBorder,
  },
  actionChipPrimaryText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  emptyLog: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  eventRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  eventTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  eventSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
});
