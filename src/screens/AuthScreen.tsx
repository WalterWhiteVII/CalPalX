import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  DEFAULT_UPLOAD_LIMIT,
  isAdminUsername,
  normalizeUsername,
} from '../core/auth';
import { COLORS, SHADOW } from '../theme/colors';

interface AuthScreenProps {
  existingUsernames: string[];
  onSignInWithPin: (username: string, pin: string) => { ok: boolean; error?: string };
  onResetPin: (username: string, newPin: string) => { ok: boolean; error?: string };
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  existingUsernames,
  onSignInWithPin,
  onResetPin,
}) => {
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const normName = normalizeUsername(username);
  const accountExists = existingUsernames.includes(normName);
  const isAdminTyped = isAdminUsername(normName);

  function handlePinChange(raw: string, setter: (v: string) => void) {
    const digitsOnly = raw.replace(/[^0-9]/g, '').slice(0, 4);
    setter(digitsOnly);
  }

  function handleSubmitLogin() {
    setErrorMsg(null);
    setSuccessMsg(null);
    const res = onSignInWithPin(username, pin);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not sign in.');
    }
  }

  function handleSubmitReset() {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (pin !== confirmPin) {
      setErrorMsg('Both 4-digit PINs must match.');
      return;
    }
    const res = onResetPin(username, pin);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not reset PIN.');
      return;
    }
    setSuccessMsg('PIN updated! Signing you in...');
  }

  function switchMode(nextMode: 'login' | 'reset') {
    setMode(nextMode);
    setPin('');
    setConfirmPin('');
    setErrorMsg(null);
    setSuccessMsg(null);
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Playful Colorful Hero Banner */}
        <View style={[styles.heroBanner, SHADOW.card]}>
          <View style={styles.mascotRow}>
            <View style={styles.mascotBubble}>
              <Text style={styles.mascotEmoji}>🥑</Text>
            </View>
            <View style={[styles.mascotBubble, styles.mascotBubbleOrange]}>
              <Text style={styles.mascotEmoji}>📸</Text>
            </View>
            <View style={[styles.mascotBubble, styles.mascotBubbleIndigo]}>
              <Text style={styles.mascotEmoji}>🔥</Text>
            </View>
          </View>
          <Text style={styles.brand}>CalPalX</Text>
          <Text style={styles.subtitle}>
            Snap 1 meal photo · Crush your deficit · Watch your streak grow!
          </Text>
        </View>

        {/* Main Username + 4-Digit PIN Card */}
        <View style={[styles.card, SHADOW.card]}>
          {/* Mode Tabs */}
          <View style={styles.modeSwitch}>
            <Pressable
              style={[styles.modeBtn, mode === 'login' && styles.modeBtnActive]}
              onPress={() => switchMode('login')}
            >
              <Text style={[styles.modeBtnText, mode === 'login' && styles.modeBtnTextActive]}>
                Sign In / Join
              </Text>
            </Pressable>
            <Pressable
              style={[styles.modeBtn, mode === 'reset' && styles.modeBtnResetActive]}
              onPress={() => switchMode('reset')}
            >
              <Text style={[styles.modeBtnText, mode === 'reset' && styles.modeBtnTextActive]}>
                Reset PIN
              </Text>
            </Pressable>
          </View>

          <Text style={styles.cardHint}>
            {mode === 'login'
              ? 'Enter any username (or email) + a 4-digit PIN. New usernames create an account automatically!'
              : 'Forgot your PIN? Pick a new 4-digit PIN below — instant reset, no email needed.'}
          </Text>

          {/* Saved quick-select user chips */}
          {existingUsernames.length > 0 && (
            <View style={styles.quickUsersWrap}>
              <Text style={styles.quickLabel}>Quick select:</Text>
              <View style={styles.quickChips}>
                {existingUsernames.slice(0, 4).map((u) => (
                  <Pressable
                    key={u}
                    style={[styles.userChip, normName === u && styles.userChipActive]}
                    onPress={() => {
                      setUsername(u);
                      setErrorMsg(null);
                    }}
                  >
                    <Text style={[styles.userChipText, normName === u && styles.userChipTextActive]}>
                      {u}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Username Input */}
          <View>
            <Text style={styles.label}>Username (or Email)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. alex or varunm0594@gmail.com"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              value={username}
              onChangeText={(txt) => {
                setUsername(txt);
                setErrorMsg(null);
              }}
            />
            {normName.length >= 3 && mode === 'login' && (
              <Text style={styles.statusHint}>
                {accountExists
                  ? '👋 Welcome back! Enter your 4-digit PIN.'
                  : '✨ New username — choose any 4-digit PIN to create your account!'}
              </Text>
            )}
          </View>

          {isAdminTyped && (
            <View style={styles.adminHint}>
              <Ionicons name="shield-checkmark" size={16} color={COLORS.indigoDark} />
              <Text style={styles.adminHintText}>
                Admin account detected — Admin Console & unlimited scans unlock after PIN!
              </Text>
            </View>
          )}

          {/* 4-Digit PIN Input with Live Visual Dots */}
          <View>
            <Text style={styles.label}>
              {mode === 'login' ? '4-Digit PIN' : 'New 4-Digit PIN'}
            </Text>
            <View style={styles.pinDotsRow}>
              {[0, 1, 2, 3].map((idx) => {
                const filled = pin.length > idx;
                return (
                  <View
                    key={idx}
                    style={[styles.pinDotBox, filled && styles.pinDotBoxFilled]}
                  >
                    <Text style={[styles.pinDotText, filled && styles.pinDotTextFilled]}>
                      {filled ? '●' : '○'}
                    </Text>
                  </View>
                );
              })}
            </View>
            <TextInput
              style={[styles.input, styles.pinInput]}
              placeholder="Enter 4 digits (e.g. 1234)"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              value={pin}
              onChangeText={(v) => handlePinChange(v, setPin)}
              onSubmitEditing={mode === 'login' ? handleSubmitLogin : undefined}
            />
          </View>

          {mode === 'reset' && (
            <View>
              <Text style={styles.label}>Confirm New 4-Digit PIN</Text>
              <TextInput
                style={[styles.input, styles.pinInput]}
                placeholder="Re-enter 4 digits"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                value={confirmPin}
                onChangeText={(v) => handlePinChange(v, setConfirmPin)}
                onSubmitEditing={handleSubmitReset}
              />
            </View>
          )}

          {errorMsg && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          {successMsg && (
            <View style={styles.successBox}>
              <Text style={styles.successText}>{successMsg}</Text>
            </View>
          )}

          {mode === 'login' ? (
            <>
              <Pressable
                style={({ pressed }) => [
                  styles.primaryBtn,
                  SHADOW.emeraldCta,
                  pressed && styles.pressed,
                ]}
                onPress={handleSubmitLogin}
              >
                <Ionicons name="lock-open-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>
                  {accountExists ? 'Sign In' : 'Create Account & Start'}
                </Text>
              </Pressable>

              <Pressable style={styles.forgotBtn} onPress={() => switchMode('reset')}>
                <Text style={styles.forgotText}>Forgot PIN? Easy 1-step reset →</Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              style={({ pressed }) => [
                styles.resetPrimaryBtn,
                SHADOW.cta,
                pressed && styles.pressed,
              ]}
              onPress={handleSubmitReset}
            >
              <Ionicons name="refresh-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Save New PIN & Sign In</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.perksRow}>
          <View style={[styles.perkPill, { backgroundColor: COLORS.primarySoft }]}>
            <Text style={[styles.perkText, { color: COLORS.primaryDark }]}>
              📸 {DEFAULT_UPLOAD_LIMIT} Free AI Scans
            </Text>
          </View>
          <View style={[styles.perkPill, { backgroundColor: COLORS.skySoft }]}>
            <Text style={[styles.perkText, { color: COLORS.sky }]}>
              🥦 Unlimited USDA Search
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 18,
    gap: 16,
  },
  heroBanner: {
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  mascotRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 2,
  },
  mascotBubble: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascotBubbleOrange: {
    backgroundColor: COLORS.coralSoft,
  },
  mascotBubbleIndigo: {
    backgroundColor: COLORS.indigoSoft,
  },
  mascotEmoji: {
    fontSize: 24,
  },
  brand: {
    fontSize: 30,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 13,
    color: '#D1FAE5',
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 19,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 13,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: COLORS.indigoDark,
  },
  modeBtnResetActive: {
    backgroundColor: COLORS.coral,
  },
  modeBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  modeBtnTextActive: {
    color: '#FFFFFF',
  },
  cardHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  quickUsersWrap: {
    gap: 6,
  },
  quickLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  quickChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  userChip: {
    backgroundColor: COLORS.indigoLighter,
    borderWidth: 1,
    borderColor: COLORS.indigoBorder,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  userChipActive: {
    backgroundColor: COLORS.indigoDark,
    borderColor: COLORS.indigoDark,
  },
  userChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.indigoDark,
  },
  userChipTextActive: {
    color: '#FFFFFF',
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  statusHint: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
    marginTop: 5,
  },
  adminHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.indigoLighter,
    borderWidth: 1,
    borderColor: COLORS.indigoBorder,
    borderRadius: 12,
    padding: 10,
  },
  adminHintText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.indigoDark,
  },
  pinDotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 8,
  },
  pinDotBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDotBoxFilled: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primaryBright,
  },
  pinDotText: {
    fontSize: 18,
    color: COLORS.textMuted,
    fontWeight: '900',
  },
  pinDotTextFilled: {
    color: COLORS.primaryDark,
  },
  pinInput: {
    textAlign: 'center',
    letterSpacing: 4,
  },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
  },
  successBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 10,
    padding: 10,
  },
  successText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  resetPrimaryBtn: {
    backgroundColor: COLORS.coral,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  forgotBtn: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.indigoDark,
  },
  perksRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  perkPill: {
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  perkText: {
    fontSize: 12,
    fontWeight: '800',
  },
});
