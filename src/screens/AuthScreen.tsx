import React, { useState } from 'react';
import {
  ActivityIndicator,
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
  createAndSendOtpChallenge,
  DEFAULT_UPLOAD_LIMIT,
  isAdminEmail,
  normalizeEmail,
  verifyOtpChallenge,
} from '../core/auth';
import { COLORS, SHADOW } from '../theme/colors';
import { OtpChallenge } from '../types';

interface AuthScreenProps {
  onAuthenticated: (email: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [email, setEmail] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isAdminTyped = isAdminEmail(email);

  async function handleSendOtp() {
    setErrorMsg(null);
    setBusy(true);
    try {
      const nextChallenge = await createAndSendOtpChallenge(email);
      setChallenge(nextChallenge);
      setCodeInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send code.');
    } finally {
      setBusy(false);
    }
  }

  function handleVerifyOtp() {
    setErrorMsg(null);
    const result = verifyOtpChallenge(challenge, codeInput);
    if (!result.ok) {
      if (result.updatedChallenge) {
        setChallenge(result.updatedChallenge);
      }
      setErrorMsg(result.error ?? 'Invalid code.');
      return;
    }
    if (challenge) {
      onAuthenticated(normalizeEmail(challenge.email));
    }
  }

  function handleReset() {
    setChallenge(null);
    setCodeInput('');
    setErrorMsg(null);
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
        <View style={styles.hero}>
          <View style={styles.logoCircle}>
            <Ionicons name="camera" size={32} color="#FFFFFF" />
          </View>
          <Text style={styles.brand}>CalPalX</Text>
          <Text style={styles.subtitle}>
            1-photo calorie tracking grounded in USDA data. Sign in with your email to save your
            daily deficit & BMR plan.
          </Text>
        </View>

        <View style={[styles.card, SHADOW.card]}>
          {!challenge ? (
            <>
              <Text style={styles.cardTitle}>Sign In with Email OTP</Text>
              <Text style={styles.cardHint}>
                No password required. We&apos;ll send a one-time 6-digit code.
              </Text>

              <View>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="you@example.com"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={setEmail}
                  onSubmitEditing={handleSendOtp}
                />
              </View>

              {isAdminTyped && (
                <View style={styles.adminHint}>
                  <Ionicons name="shield-checkmark" size={16} color={COLORS.info} />
                  <Text style={styles.adminHintText}>
                    Admin email detected — Admin Mode & unlimited scans will unlock after OTP.
                  </Text>
                </View>
              )}

              {errorMsg && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <Pressable
                style={[styles.primaryBtn, busy && styles.disabledBtn]}
                onPress={handleSendOtp}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Ionicons name="mail-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>Send 6-Digit Code</Text>
                  </>
                )}
              </Pressable>
            </>
          ) : (
            <>
              <View style={styles.stepHeader}>
                <Text style={styles.cardTitle}>Enter 6-Digit Code</Text>
                <Pressable onPress={handleReset}>
                  <Text style={styles.linkText}>Change email</Text>
                </Pressable>
              </View>

              <Text style={styles.cardHint}>
                {challenge.deliveryMode === 'emailjs'
                  ? `We emailed a 6-digit verification code to ${challenge.email}.`
                  : `Instant OTP generated for ${challenge.email} (valid 5 min).`}
              </Text>

              {challenge.deliveryMode === 'instant_local' && (
                <View style={styles.devOtpBox}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.devOtpLabel}>Your Verification Code (Local OTP Mode)</Text>
                    <Text style={styles.devOtpCode}>{challenge.code}</Text>
                    <Text style={styles.devOtpNote}>
                      Add EmailJS keys in .env.local for live inbox email delivery.
                    </Text>
                  </View>
                  <Pressable
                    style={styles.autofillBtn}
                    onPress={() => setCodeInput(challenge.code)}
                  >
                    <Text style={styles.autofillText}>Fill</Text>
                  </Pressable>
                </View>
              )}

              <View>
                <Text style={styles.label}>6-Digit OTP</Text>
                <TextInput
                  style={[styles.input, styles.codeInput]}
                  placeholder="123456"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="number-pad"
                  maxLength={6}
                  value={codeInput}
                  onChangeText={setCodeInput}
                  onSubmitEditing={handleVerifyOtp}
                />
              </View>

              {errorMsg && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <Pressable style={styles.primaryBtn} onPress={handleVerifyOtp}>
                <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Verify & Continue</Text>
              </Pressable>

              <Pressable style={styles.resendBtn} onPress={handleSendOtp} disabled={busy}>
                <Text style={styles.resendText}>Resend code</Text>
              </Pressable>
            </>
          )}
        </View>

        <View style={styles.footerInfo}>
          <Text style={styles.footerText}>
            Each free account includes {DEFAULT_UPLOAD_LIMIT} AI meal photo scans + unlimited
            0-token USDA & barcode logging.
          </Text>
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
    padding: 20,
    gap: 18,
  },
  hero: {
    alignItems: 'center',
    gap: 8,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14,
  },
  stepHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  cardHint: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginTop: -6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  codeInput: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 6,
    textAlign: 'center',
  },
  adminHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.infoSoft,
    borderRadius: 10,
    padding: 10,
  },
  adminHintText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.info,
  },
  devOtpBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderRadius: 12,
    padding: 12,
  },
  devOtpLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  devOtpCode: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 4,
    color: COLORS.text,
    marginTop: 2,
  },
  devOtpNote: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  autofillBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  autofillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.danger,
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
  disabledBtn: {
    opacity: 0.65,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  resendBtn: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  resendText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  footerInfo: {
    paddingHorizontal: 12,
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
});
