import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { computeAdminStats, getUploadQuotaStatus } from '../core/auth';
import { COLORS, SHADOW } from '../theme/colors';
import { UsageEvent, UserAccount } from '../types';

interface AdminScreenProps {
  adminUsername: string;
  accounts: UserAccount[];
  usageEvents: UsageEvent[];
  onResetUserUploads: (username: string) => void;
  onAddUserCredits: (username: string, extraScans: number) => void;
  onLogout: () => void;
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
  adminUsername,
  accounts,
  usageEvents,
  onResetUserUploads,
  onAddUserCredits,
  onLogout,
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
      {/* Colorful Admin Header */}
      <View style={[styles.headerBanner, SHADOW.card]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>🛡️ Admin Console</Text>
          <Text style={styles.sub}>{adminUsername}</Text>
        </View>
        <Pressable style={styles.logoutBtn} onPress={onLogout}>
          <Ionicons name="log-out-outline" size={15} color="#FFFFFF" />
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </View>

      {/* AI Usage Metrics */}
      <View style={[styles.card, SHADOW.card]}>
        <Text style={styles.sectionTitle}>🤖 AI Usage & Token Efficiency</Text>
        <View style={styles.kpiGrid}>
          <View style={[styles.kpiBox, { backgroundColor: COLORS.indigoLighter }]}>
            <Text style={styles.kpiLabel}>AI Scans</Text>
            <Text style={[styles.kpiVal, { color: COLORS.indigoDark }]}>
              {stats.totalPhotoScans}
            </Text>
            <Text style={styles.kpiHint}>
              {stats.failedPhotoScans > 0 ? `${stats.failedPhotoScans} failed` : '0 errors'}
            </Text>
          </View>
          <View style={[styles.kpiBox, { backgroundColor: COLORS.primaryLighter }]}>
            <Text style={styles.kpiLabel}>Tokens</Text>
            <Text style={[styles.kpiVal, { color: COLORS.primaryDark }]}>
              {stats.totalTokensUsed.toLocaleString()}
            </Text>
            <Text style={styles.kpiHint}>~{stats.avgTokensPerScan}/scan</Text>
          </View>
          <View style={[styles.kpiBox, { backgroundColor: COLORS.skySoft }]}>
            <Text style={styles.kpiLabel}>USDA %</Text>
            <Text style={[styles.kpiVal, { color: COLORS.sky }]}>
              {Math.round(stats.avgGroundedRatio * 100)}%
            </Text>
            <Text style={styles.kpiHint}>verified</Text>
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
        <Text style={styles.sectionTitle}>📊 App Usage Overview</Text>
        <View style={styles.kpiGrid}>
          <View style={[styles.kpiBox, { backgroundColor: COLORS.violetSoft }]}>
            <Text style={styles.kpiLabel}>Users</Text>
            <Text style={[styles.kpiVal, { color: COLORS.fat }]}>{stats.totalUsers}</Text>
            <Text style={styles.kpiHint}>{stats.activeUsersToday} active today</Text>
          </View>
          <View style={[styles.kpiBox, { backgroundColor: COLORS.coralLighter }]}>
            <Text style={styles.kpiLabel}>Meals</Text>
            <Text style={[styles.kpiVal, { color: COLORS.coral }]}>{stats.totalMealsLogged}</Text>
            <Text style={styles.kpiHint}>all users</Text>
          </View>
          <View style={[styles.kpiBox, { backgroundColor: COLORS.amberLighter }]}>
            <Text style={styles.kpiLabel}>At 5/5 Cap</Text>
            <Text style={[styles.kpiVal, { color: COLORS.amber }]}>
              {stats.usersAtUploadLimit}
            </Text>
            <Text style={styles.kpiHint}>users maxed</Text>
          </View>
        </View>

        <View style={styles.methodStrip}>
          <Text style={styles.methodItem}>📸 Photo: {stats.mealsByMethod.photo}</Text>
          <Text style={styles.methodItem}>🔍 Search: {stats.mealsByMethod.search}</Text>
          <Text style={styles.methodItem}>🏷️ Barcode: {stats.mealsByMethod.barcode}</Text>
          <Text style={styles.methodItem}>✨ Demo: {stats.mealsByMethod.demo}</Text>
        </View>
      </View>

      {/* Per-User Accounts & Quota Management */}
      <View style={[styles.card, SHADOW.card]}>
        <Text style={styles.sectionTitle}>👥 Accounts & 5-Upload Quotas</Text>
        {sortedAccounts.map((acc) => {
          const quota = getUploadQuotaStatus(acc);
          return (
            <View key={acc.username} style={styles.userCard}>
              <View style={styles.userTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.userEmail} numberOfLines={1}>
                    @{acc.username}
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
                    onPress={() => onResetUserUploads(acc.username)}
                  >
                    <Text style={styles.actionChipText}>Reset (0/{quota.limit})</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.actionChip, styles.actionChipPrimary]}
                    onPress={() => onAddUserCredits(acc.username, 5)}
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
        <Text style={styles.sectionTitle}>🕒 Recent Activity Log</Text>
        {recentEvents.length === 0 ? (
          <Text style={styles.emptyLog}>No events recorded yet.</Text>
        ) : (
          recentEvents.map((ev) => (
            <View key={ev.id} style={styles.eventRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.eventTitle}>
                  {ev.type === 'photo_scan'
                    ? `📸 AI Scan: ${ev.mealTitle ?? 'Meal'} (${ev.tokensUsed ?? 0} tok)`
                    : ev.type === 'photo_scan_error'
                      ? `⚠️ Scan Error: ${ev.errorMessage?.slice(0, 60) ?? 'Failed'}`
                      : ev.type === 'meal_logged'
                        ? `🍽️ Meal (${ev.sourceMethod ?? 'search'}): ${ev.mealTitle ?? 'Meal'}`
                        : ev.type === 'pin_reset'
                          ? '🔑 PIN Reset'
                          : '🔓 Signed In (PIN)'}
                </Text>
                <Text style={styles.eventSub}>
                  @{ev.username} • {formatShortTime(ev.timestamp)}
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
    padding: 14,
    paddingBottom: 36,
    gap: 14,
  },
  headerBanner: {
    backgroundColor: COLORS.indigoDark,
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 21,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  sub: {
    fontSize: 12,
    color: '#C7D2FE',
    fontWeight: '700',
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  kpiBox: {
    flex: 1,
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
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
    fontWeight: '600',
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
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  methodItem: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.text,
  },
  userCard: {
    backgroundColor: COLORS.bg,
    borderRadius: 14,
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
    backgroundColor: COLORS.indigoSoft,
  },
  rolePillUser: {
    backgroundColor: COLORS.primarySoft,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  rolePillAdminText: {
    color: COLORS.indigoDark,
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
