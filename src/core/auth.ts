import { AdminStatsSummary, OtpChallenge, UsageEvent, UserAccount } from '../types';
import { formatIsoDate } from './metabolism';

export const ADMIN_EMAIL = 'varunm0594@gmail.com';
export const DEFAULT_UPLOAD_LIMIT = 5;
export const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const MAX_OTP_ATTEMPTS = 5;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const clean = normalizeEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
}

export function isAdminEmail(email: string): boolean {
  return normalizeEmail(email) === ADMIN_EMAIL;
}

/**
 * Generates a 6-digit numeric OTP code (100000..999999).
 */
export function generateOtpCode(): string {
  const random = Math.floor(100000 + Math.random() * 900000);
  return String(random);
}

/**
 * Creates a fresh OTP challenge and optionally sends it via EmailJS if configured in .env.local.
 * Falls back cleanly to instant on-screen OTP mode when no email service keys are configured.
 */
export async function createAndSendOtpChallenge(
  rawEmail: string,
  now: number = Date.now()
): Promise<OtpChallenge> {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    throw new Error('Please enter a valid email address.');
  }

  const code = generateOtpCode();
  const expiresAt = now + OTP_TTL_MS;

  const serviceId =
    typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_EMAILJS_SERVICE_ID?.trim() : '';
  const templateId =
    typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_EMAILJS_TEMPLATE_ID?.trim() : '';
  const publicKey =
    typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_EMAILJS_PUBLIC_KEY?.trim() : '';

  let deliveryMode: 'emailjs' | 'instant_local' = 'instant_local';

  if (serviceId && templateId && publicKey) {
    try {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: serviceId,
          template_id: templateId,
          user_id: publicKey,
          template_params: {
            to_email: email,
            otp_code: code,
            app_name: 'CalPalX',
          },
        }),
      });
      if (res.ok) {
        deliveryMode = 'emailjs';
      }
    } catch {
      // Fall back to local instant OTP delivery if network or EmailJS fails
      deliveryMode = 'instant_local';
    }
  }

  return {
    email,
    code,
    expiresAt,
    attempts: 0,
    deliveryMode,
  };
}

export function verifyOtpChallenge(
  challenge: OtpChallenge | null,
  inputCode: string,
  now: number = Date.now()
): { ok: boolean; error?: string; updatedChallenge?: OtpChallenge } {
  if (!challenge) {
    return { ok: false, error: 'Request an OTP code first.' };
  }
  if (now > challenge.expiresAt) {
    return { ok: false, error: 'OTP expired. Request a fresh 6-digit code.' };
  }
  if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
    return { ok: false, error: 'Too many incorrect attempts. Request a new code.' };
  }

  const cleanInput = inputCode.replace(/\s+/g, '');
  if (cleanInput !== challenge.code) {
    return {
      ok: false,
      error: 'Incorrect 6-digit code. Please try again.',
      updatedChallenge: { ...challenge, attempts: challenge.attempts + 1 },
    };
  }

  return { ok: true };
}

/**
 * Creates a brand-new user account record with the default 5-upload quota (or admin role).
 */
export function createUserAccount(rawEmail: string, now: number = Date.now()): UserAccount {
  const email = normalizeEmail(rawEmail);
  return {
    email,
    role: isAdminEmail(email) ? 'admin' : 'user',
    createdAt: now,
    lastLoginAt: now,
    lastActiveAt: now,
    uploadsUsed: 0,
    uploadLimit: DEFAULT_UPLOAD_LIMIT,
    totalMealsLogged: 0,
    totalTokensUsed: 0,
  };
}

/**
 * Checks whether a user can perform another AI photo upload.
 * Admin account (varunm0594@gmail.com) has unlimited photo uploads.
 */
export function getUploadQuotaStatus(account: UserAccount): {
  allowed: boolean;
  isUnlimited: boolean;
  used: number;
  limit: number;
  remaining: number;
} {
  const isUnlimited = account.role === 'admin' || isAdminEmail(account.email);
  const limit = account.uploadLimit ?? DEFAULT_UPLOAD_LIMIT;
  const used = account.uploadsUsed ?? 0;

  if (isUnlimited) {
    return {
      allowed: true,
      isUnlimited: true,
      used,
      limit: Infinity,
      remaining: Infinity,
    };
  }

  const remaining = Math.max(0, limit - used);
  return {
    allowed: remaining > 0,
    isUnlimited: false,
    used,
    limit,
    remaining,
  };
}

/**
 * Aggregates app-wide AI usage and engagement metrics for the Admin dashboard.
 */
export function computeAdminStats(
  accounts: UserAccount[],
  events: UsageEvent[],
  referenceDate: Date = new Date()
): AdminStatsSummary {
  const todayIso = formatIsoDate(referenceDate);

  const activeUsersTodaySet = new Set<string>();
  let totalPhotoScans = 0;
  let failedPhotoScans = 0;
  let totalTokensUsed = 0;
  let groundedSum = 0;
  let groundedCount = 0;
  let totalMealsLogged = 0;
  const mealsByMethod = { photo: 0, search: 0, barcode: 0, demo: 0 };
  const scansByModel: Record<string, { scans: number; tokens: number }> = {};

  for (const ev of events) {
    if (ev.date === todayIso) {
      activeUsersTodaySet.add(ev.userEmail);
    }

    if (ev.type === 'photo_scan') {
      totalPhotoScans++;
      const tok = ev.tokensUsed ?? 0;
      totalTokensUsed += tok;
      if (typeof ev.groundedRatio === 'number') {
        groundedSum += ev.groundedRatio;
        groundedCount++;
      }
      const modelKey = ev.model || ev.provider || 'unknown';
      if (!scansByModel[modelKey]) {
        scansByModel[modelKey] = { scans: 0, tokens: 0 };
      }
      scansByModel[modelKey].scans += 1;
      scansByModel[modelKey].tokens += tok;
    } else if (ev.type === 'photo_scan_error') {
      failedPhotoScans++;
    } else if (ev.type === 'meal_logged') {
      totalMealsLogged++;
      const method = ev.sourceMethod ?? 'search';
      if (method in mealsByMethod) {
        mealsByMethod[method] += 1;
      }
    }
  }

  // Include users who logged in today even if they have no events yet
  for (const acc of accounts) {
    if (formatIsoDate(new Date(acc.lastActiveAt)) === todayIso) {
      activeUsersTodaySet.add(acc.email);
    }
  }

  const usersAtUploadLimit = accounts.filter((acc) => !getUploadQuotaStatus(acc).allowed).length;

  return {
    totalUsers: accounts.length,
    activeUsersToday: activeUsersTodaySet.size,
    usersAtUploadLimit,
    totalPhotoScans,
    failedPhotoScans,
    totalTokensUsed,
    avgTokensPerScan: totalPhotoScans > 0 ? Math.round(totalTokensUsed / totalPhotoScans) : 0,
    avgGroundedRatio:
      groundedCount > 0 ? Math.round((groundedSum / groundedCount) * 100) / 100 : 1,
    totalMealsLogged,
    mealsByMethod,
    scansByModel,
  };
}
