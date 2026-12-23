import { AdminStatsSummary, UsageEvent, UserAccount } from '../types';
import { formatIsoDate } from './metabolism';

export const ADMIN_IDENTIFIERS = new Set(['varunm0594@gmail.com', 'varunm0594']);
export const ADMIN_EMAIL = 'varunm0594@gmail.com';
export const DEFAULT_UPLOAD_LIMIT = 5;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * Allows simple usernames (3-40 chars: letters, numbers, ., _, -, @) so both
 * short handles like `alex` and emails like `varunm0594@gmail.com` work smoothly.
 */
export function isValidUsername(raw: string): boolean {
  const clean = normalizeUsername(raw);
  return /^[a-z0-9._@-]{3,50}$/.test(clean);
}

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin.trim());
}

export function isAdminUsername(raw: string): boolean {
  return ADMIN_IDENTIFIERS.has(normalizeUsername(raw));
}

/**
 * Deterministic lightweight hash for storing a 4-digit PIN locally without raw plaintext.
 */
export function hashPin(username: string, pin: string): string {
  const input = `calpalx:${normalizeUsername(username)}:${pin.trim()}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `pin_${(h2 >>> 0).toString(16)}_${(h1 >>> 0).toString(16)}`;
}

export function createUserAccount(
  rawUsername: string,
  pin: string,
  now: number = Date.now()
): UserAccount {
  const username = normalizeUsername(rawUsername);
  return {
    username,
    pinHash: hashPin(username, pin),
    role: isAdminUsername(username) ? 'admin' : 'user',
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
 * Signs in an existing user or creates a new account if username is new.
 */
export function authenticateWithPin(
  accounts: Record<string, UserAccount>,
  rawUsername: string,
  rawPin: string,
  now: number = Date.now()
):
  | { ok: true; isNewUser: boolean; account: UserAccount; accounts: Record<string, UserAccount> }
  | { ok: false; error: string } {
  const username = normalizeUsername(rawUsername);
  const pin = rawPin.trim();

  if (!isValidUsername(username)) {
    return {
      ok: false,
      error: 'Enter a username (3+ letters/numbers) or email.',
    };
  }
  if (!isValidPin(pin)) {
    return {
      ok: false,
      error: 'PIN must be exactly 4 digits (e.g. 1234).',
    };
  }

  const existing = accounts[username];
  if (!existing) {
    const created = createUserAccount(username, pin, now);
    return {
      ok: true,
      isNewUser: true,
      account: created,
      accounts: { ...accounts, [username]: created },
    };
  }

  const expectedHash = hashPin(username, pin);
  // If account was migrated from legacy OTP without a pinHash, set this PIN automatically
  if (!existing.pinHash || existing.pinHash === expectedHash) {
    const updated: UserAccount = {
      ...existing,
      pinHash: expectedHash,
      role: isAdminUsername(username) ? 'admin' : existing.role,
      lastLoginAt: now,
      lastActiveAt: now,
    };
    return {
      ok: true,
      isNewUser: false,
      account: updated,
      accounts: { ...accounts, [username]: updated },
    };
  }

  return {
    ok: false,
    error: 'Wrong 4-digit PIN. Tap "Forgot PIN?" below for an instant reset.',
  };
}

/**
 * Easy 1-step PIN reset for any existing account.
 */
export function resetAccountPin(
  accounts: Record<string, UserAccount>,
  rawUsername: string,
  newPin: string,
  now: number = Date.now()
):
  | { ok: true; account: UserAccount; accounts: Record<string, UserAccount> }
  | { ok: false; error: string } {
  const username = normalizeUsername(rawUsername);
  const pin = newPin.trim();

  if (!isValidUsername(username)) {
    return { ok: false, error: 'Enter your username to reset its PIN.' };
  }
  if (!isValidPin(pin)) {
    return { ok: false, error: 'New PIN must be exactly 4 digits.' };
  }

  const existing = accounts[username];
  if (!existing) {
    return {
      ok: false,
      error: `No account found for "${username}". Just sign in to create it!`,
    };
  }

  const updated: UserAccount = {
    ...existing,
    pinHash: hashPin(username, pin),
    lastLoginAt: now,
    lastActiveAt: now,
  };

  return {
    ok: true,
    account: updated,
    accounts: { ...accounts, [username]: updated },
  };
}

/**
 * Checks whether a user can perform another AI photo upload.
 * Admin account (varunm0594@gmail.com / varunm0594) has unlimited photo uploads.
 */
export function getUploadQuotaStatus(account: UserAccount): {
  allowed: boolean;
  isUnlimited: boolean;
  used: number;
  limit: number;
  remaining: number;
} {
  const isUnlimited = account.role === 'admin' || isAdminUsername(account.username);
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
      activeUsersTodaySet.add(ev.username);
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

  for (const acc of accounts) {
    if (formatIsoDate(new Date(acc.lastActiveAt)) === todayIso) {
      activeUsersTodaySet.add(acc.username);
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
