import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getUploadQuotaStatus } from '../core/auth';
import {
  ACTIVITY_MULTIPLIERS,
  cmToFtIn,
  formatFriendlyDate,
  formatIsoDate,
  formatWeight,
  ftInToCm,
  kgToLb,
  lbToKg,
} from '../core/metabolism';
import { FREE_LLM_PROVIDERS } from '../core/photoAnalyzer';
import { COLORS, SHADOW } from '../theme/colors';
import {
  ActivityLevel,
  GoalProjection,
  LlmProvider,
  LlmSettings,
  MetabolismSummary,
  UserAccount,
  UserProfile,
  WeightLogEntry,
} from '../types';

interface GoalScreenProps {
  account: UserAccount;
  profile: UserProfile;
  metabolism: MetabolismSummary;
  projection: GoalProjection;
  weights: WeightLogEntry[];
  llmSettings: LlmSettings;
  onUpdateProfile: (next: UserProfile) => void;
  onLogWeight: (entry: WeightLogEntry) => void;
  onUpdateLlmSettings: (next: LlmSettings) => void;
  onSignOut: () => void;
}

const DEFICIT_PRESETS = [250, 500, 750];

export const GoalScreen: React.FC<GoalScreenProps> = ({
  account,
  profile,
  metabolism,
  projection,
  weights,
  llmSettings,
  onUpdateProfile,
  onLogWeight,
  onUpdateLlmSettings,
  onSignOut,
}) => {
  const isImperial = profile.unitSystem === 'imperial';
  const quota = getUploadQuotaStatus(account);
  const [weightCheckIn, setWeightCheckIn] = useState(
    isImperial ? String(kgToLb(profile.currentWeightKg)) : String(profile.currentWeightKg)
  );
  const [showKey, setShowKey] = useState(false);

  const heightImperial = cmToFtIn(profile.heightCm);

  function updateNumber(field: 'age' | 'heightCm' | 'targetDailyDeficit', raw: string) {
    const val = Number(raw);
    if (!Number.isFinite(val)) return;
    onUpdateProfile({ ...profile, [field]: val });
  }

  function updateWeightField(field: 'currentWeightKg' | 'goalWeightKg', raw: string) {
    const val = Number(raw);
    if (!Number.isFinite(val) || val <= 0) return;
    const kg = isImperial ? lbToKg(val) : val;
    onUpdateProfile({ ...profile, [field]: kg });
  }

  function handleRecordWeighIn() {
    const val = Number(weightCheckIn);
    if (!Number.isFinite(val) || val <= 0) return;
    const kg = isImperial ? lbToKg(val) : val;
    onLogWeight({ date: formatIsoDate(new Date()), weightKg: kg });
    onUpdateProfile({ ...profile, currentWeightKg: kg });
  }

  function handleSelectProvider(provider: LlmProvider) {
    onUpdateLlmSettings({
      ...llmSettings,
      provider,
      model: FREE_LLM_PROVIDERS[provider].defaultModel,
    });
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.screenTitle}>BMR, Goal & Free AI</Text>

      {/* Signed-in Account Card with clear Log Out button */}
      <View style={[styles.accountCard, SHADOW.card]}>
        <View style={{ flex: 1 }}>
          <View style={styles.accountRow}>
            <Text style={styles.accountEmail} numberOfLines={1}>
              @{account.username}
            </Text>
            {account.role === 'admin' && (
              <View style={styles.adminChip}>
                <Text style={styles.adminChipText}>🛡️ ADMIN</Text>
              </View>
            )}
          </View>
          <Text style={styles.accountSub}>
            {quota.isUnlimited
              ? `Unlimited AI photo scans (${quota.used} used)`
              : `AI photo scans: ${quota.used} / ${quota.limit} used (${quota.remaining} left)`}
          </Text>
        </View>
        <Pressable style={styles.signOutBtn} onPress={onSignOut}>
          <Ionicons name="log-out-outline" size={16} color={COLORS.danger} />
          <Text style={styles.signOutText}>Log Out</Text>
        </Pressable>
      </View>

      {/* Live Projection Card */}
      <View style={[styles.summaryCard, SHADOW.card]}>
        <View style={styles.summaryGrid}>
          <View style={styles.summaryCell}>
            <Text style={styles.summaryLabel}>BMR</Text>
            <Text style={styles.summaryVal}>{metabolism.bmr.toLocaleString()}</Text>
            <Text style={styles.summarySub}>kcal/day</Text>
          </View>
          <View style={styles.summaryCell}>
            <Text style={styles.summaryLabel}>TDEE</Text>
            <Text style={styles.summaryVal}>{metabolism.tdee.toLocaleString()}</Text>
            <Text style={styles.summarySub}>kcal/day</Text>
          </View>
          <View style={styles.summaryCell}>
            <Text style={styles.summaryLabel}>TARGET</Text>
            <Text style={[styles.summaryVal, { color: COLORS.primary }]}>
              {metabolism.dailyTargetCalories.toLocaleString()}
            </Text>
            <Text style={styles.summarySub}>kcal/day</Text>
          </View>
        </View>

        <View style={styles.etaBox}>
          <Ionicons name="flag" size={18} color={COLORS.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.etaHeadline}>
              {projection.estimatedDays !== null && projection.estimatedGoalDate
                ? projection.estimatedDays === 0
                  ? 'Goal weight reached!'
                  : `${projection.estimatedWeeks} weeks (${projection.estimatedDays} days) → ${formatFriendlyDate(
                      projection.estimatedGoalDate
                    )}`
                : projection.statusMessage}
            </Text>
            {projection.direction !== 'maintain' && (
              <Text style={styles.etaSub}>
                {formatWeight(projection.weightDeltaKg, profile.unitSystem)} to{' '}
                {projection.direction} • {formatWeight(projection.weeklyRateKg, profile.unitSystem)}
                /wk
              </Text>
            )}
          </View>
        </View>

        {metabolism.belowBmrWarning && (
          <View style={styles.warningPill}>
            <Ionicons name="warning-outline" size={15} color={COLORS.amber} />
            <Text style={styles.warningText}>
              Daily target is below your BMR ({metabolism.bmr} kcal). Consider a gentler deficit.
            </Text>
          </View>
        )}
      </View>

      {/* Body Stats & BMR Inputs */}
      <View style={[styles.card, SHADOW.card]}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>Your Body & Goal</Text>
          <View style={styles.unitToggle}>
            {(['imperial', 'metric'] as const).map((u) => (
              <Pressable
                key={u}
                style={[styles.unitBtn, profile.unitSystem === u && styles.unitBtnActive]}
                onPress={() => onUpdateProfile({ ...profile, unitSystem: u })}
              >
                <Text
                  style={[styles.unitBtnText, profile.unitSystem === u && styles.unitBtnTextActive]}
                >
                  {u === 'imperial' ? 'lb / ft' : 'kg / cm'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Sex + Age */}
        <View style={styles.row2}>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>Sex (for BMR)</Text>
            <View style={styles.pillGroup}>
              {(['male', 'female'] as const).map((s) => (
                <Pressable
                  key={s}
                  style={[styles.chip, profile.sex === s && styles.chipActive]}
                  onPress={() => onUpdateProfile({ ...profile, sex: s })}
                >
                  <Text style={[styles.chipText, profile.sex === s && styles.chipTextActive]}>
                    {s === 'male' ? 'Male' : 'Female'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={{ width: 92 }}>
            <Text style={styles.fieldLabel}>Age</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              defaultValue={String(profile.age)}
              onEndEditing={(e) => updateNumber('age', e.nativeEvent.text)}
            />
          </View>
        </View>

        {/* Height */}
        {isImperial ? (
          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Height (ft)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                defaultValue={String(heightImperial.feet)}
                onEndEditing={(e) => {
                  const ft = Number(e.nativeEvent.text);
                  if (Number.isFinite(ft)) {
                    onUpdateProfile({
                      ...profile,
                      heightCm: ftInToCm(ft, heightImperial.inches),
                    });
                  }
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Height (in)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                defaultValue={String(heightImperial.inches)}
                onEndEditing={(e) => {
                  const inch = Number(e.nativeEvent.text);
                  if (Number.isFinite(inch)) {
                    onUpdateProfile({
                      ...profile,
                      heightCm: ftInToCm(heightImperial.feet, inch),
                    });
                  }
                }}
              />
            </View>
          </View>
        ) : (
          <View>
            <Text style={styles.fieldLabel}>Height (cm)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              defaultValue={String(Math.round(profile.heightCm))}
              onEndEditing={(e) => updateNumber('heightCm', e.nativeEvent.text)}
            />
          </View>
        )}

        {/* Current & Goal Weight */}
        <View style={styles.row2}>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>
              Current Weight ({isImperial ? 'lb' : 'kg'})
            </Text>
            <TextInput
              key={`cur-${profile.unitSystem}-${profile.currentWeightKg}`}
              style={styles.input}
              keyboardType="decimal-pad"
              defaultValue={
                isImperial
                  ? String(kgToLb(profile.currentWeightKg))
                  : String(profile.currentWeightKg)
              }
              onEndEditing={(e) => updateWeightField('currentWeightKg', e.nativeEvent.text)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>
              Goal Weight ({isImperial ? 'lb' : 'kg'})
            </Text>
            <TextInput
              key={`goal-${profile.unitSystem}-${profile.goalWeightKg}`}
              style={styles.input}
              keyboardType="decimal-pad"
              defaultValue={
                isImperial ? String(kgToLb(profile.goalWeightKg)) : String(profile.goalWeightKg)
              }
              onEndEditing={(e) => updateWeightField('goalWeightKg', e.nativeEvent.text)}
            />
          </View>
        </View>

        {/* Activity Level */}
        <View>
          <Text style={styles.fieldLabel}>Activity Level</Text>
          <View style={styles.wrapChips}>
            {(Object.keys(ACTIVITY_MULTIPLIERS) as ActivityLevel[]).map((lvl) => {
              const active = profile.activityLevel === lvl;
              return (
                <Pressable
                  key={lvl}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => onUpdateProfile({ ...profile, activityLevel: lvl })}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {ACTIVITY_MULTIPLIERS[lvl].shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Target Daily Deficit */}
        <View>
          <Text style={styles.fieldLabel}>Target Daily Deficit (kcal/day)</Text>
          <View style={styles.pillGroup}>
            {DEFICIT_PRESETS.map((def) => {
              const active = profile.targetDailyDeficit === def;
              return (
                <Pressable
                  key={def}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => onUpdateProfile({ ...profile, targetDailyDeficit: def })}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    -{def} kcal
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Quick Weight Check-in */}
      <View style={[styles.card, SHADOW.card]}>
        <Text style={styles.cardTitle}>Weight Check-In</Text>
        <View style={styles.row2}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            keyboardType="decimal-pad"
            value={weightCheckIn}
            onChangeText={setWeightCheckIn}
            placeholder={`Today's weight (${isImperial ? 'lb' : 'kg'})`}
            placeholderTextColor={COLORS.textMuted}
          />
          <Pressable style={styles.logWeightBtn} onPress={handleRecordWeighIn}>
            <Text style={styles.logWeightText}>Log</Text>
          </Pressable>
        </View>

        {weights.length > 0 && (
          <View style={styles.weightList}>
            {weights.slice(-4).reverse().map((w) => (
              <View key={w.date} style={styles.weightRow}>
                <Text style={styles.weightDate}>{formatFriendlyDate(w.date)}</Text>
                <Text style={styles.weightVal}>
                  {formatWeight(w.weightKg, profile.unitSystem)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Free Vision LLM Settings */}
      <View style={[styles.card, SHADOW.card]}>
        <Text style={styles.cardTitle}>Free Vision LLM (Low-Token Mode)</Text>
        <Text style={styles.helperText}>
          CalPalX compresses photos to 512px and sends a ~88-token prompt directly to your free
          provider, then grounds calories in USDA & Open Food Facts (0 tokens for nutrition math).
        </Text>

        <View style={styles.wrapChips}>
          {(Object.keys(FREE_LLM_PROVIDERS) as LlmProvider[]).map((prov) => {
            const active = llmSettings.provider === prov;
            return (
              <Pressable
                key={prov}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => handleSelectProvider(prov)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {prov === 'gemini' ? 'Gemini Free' : prov === 'groq' ? 'Groq Free' : 'OpenRouter'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.providerHint}>
          {FREE_LLM_PROVIDERS[llmSettings.provider].freeTierInfo}
        </Text>

        <View>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Free API Key (saved locally on device)</Text>
            <Pressable onPress={() => setShowKey((s) => !s)}>
              <Text style={styles.linkText}>{showKey ? 'Hide' : 'Show'}</Text>
            </Pressable>
          </View>
          <TextInput
            style={styles.input}
            secureTextEntry={!showKey}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={`Paste ${llmSettings.provider} API key...`}
            placeholderTextColor={COLORS.textMuted}
            value={llmSettings.apiKey}
            onChangeText={(apiKey) => onUpdateLlmSettings({ ...llmSettings, apiKey })}
          />
        </View>

        <View>
          <Text style={styles.fieldLabel}>Model ID</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            value={llmSettings.model}
            onChangeText={(model) => onUpdateLlmSettings({ ...llmSettings, model })}
          />
        </View>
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
  screenTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.text,
  },
  accountCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accountEmail: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    flexShrink: 1,
  },
  adminChip: {
    backgroundColor: COLORS.infoSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  adminChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.info,
  },
  accountSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  signOutText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.danger,
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryCell: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.5,
  },
  summaryVal: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 2,
  },
  summarySub: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  etaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.primarySoft,
    borderRadius: 12,
    padding: 12,
  },
  etaHeadline: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  etaSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  warningPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.amberSoft,
    borderRadius: 10,
    padding: 10,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.amber,
    fontWeight: '600',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  unitToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 8,
    padding: 2,
  },
  unitBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  unitBtnActive: {
    backgroundColor: COLORS.surface,
  },
  unitBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  unitBtnTextActive: {
    color: COLORS.text,
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-end',
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 5,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  pillGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.primaryDark,
  },
  logWeightBtn: {
    backgroundColor: COLORS.text,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 11,
    justifyContent: 'center',
  },
  logWeightText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  weightList: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    gap: 6,
  },
  weightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weightDate: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  weightVal: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  helperText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  providerHint: {
    fontSize: 12,
    color: COLORS.primaryDark,
    fontWeight: '600',
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 5,
  },
});
