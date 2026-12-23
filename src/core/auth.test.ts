import { describe, expect, it } from 'vitest';
import {
  ADMIN_EMAIL,
  computeAdminStats,
  createAndSendOtpChallenge,
  createUserAccount,
  DEFAULT_UPLOAD_LIMIT,
  getUploadQuotaStatus,
  isAdminEmail,
  isValidEmail,
  OTP_TTL_MS,
  verifyOtpChallenge,
} from './auth';
import { UsageEvent } from '../types';

describe('auth, 5-upload quota, and admin analytics', () => {
  it('validates emails and recognizes admin email case-insensitively', () => {
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('bad-email')).toBe(false);
    expect(isAdminEmail('VarunM0594@Gmail.com')).toBe(true);
    expect(isAdminEmail(ADMIN_EMAIL)).toBe(true);
    expect(isAdminEmail('other@gmail.com')).toBe(false);
  });

  it('generates and verifies 6-digit OTP with expiry and attempt protection', async () => {
    const now = 1_700_000_000_000;
    const challenge = await createAndSendOtpChallenge('alice@example.com', now);
    expect(challenge.code).toMatch(/^\d{6}$/);
    expect(challenge.deliveryMode).toBe('instant_local');

    // Wrong code increments attempts
    const bad = verifyOtpChallenge(challenge, '000000', now + 1000);
    expect(bad.ok).toBe(false);
    expect(bad.updatedChallenge?.attempts).toBe(1);

    // Expired code fails
    const expired = verifyOtpChallenge(challenge, challenge.code, now + OTP_TTL_MS + 1);
    expect(expired.ok).toBe(false);

    // Valid code within TTL succeeds
    const good = verifyOtpChallenge(challenge, challenge.code, now + 5000);
    expect(good.ok).toBe(true);
  });

  it('enforces the 5-upload limit for regular users and unlimited for admin', () => {
    const user = createUserAccount('testuser@example.com');
    expect(user.role).toBe('user');
    expect(user.uploadLimit).toBe(DEFAULT_UPLOAD_LIMIT);
    expect(getUploadQuotaStatus(user)).toMatchObject({
      allowed: true,
      isUnlimited: false,
      used: 0,
      limit: 5,
      remaining: 5,
    });

    const maxedUser = { ...user, uploadsUsed: 5 };
    expect(getUploadQuotaStatus(maxedUser)).toMatchObject({
      allowed: false,
      remaining: 0,
    });

    const admin = createUserAccount('varunm0594@gmail.com');
    expect(admin.role).toBe('admin');
    expect(getUploadQuotaStatus({ ...admin, uploadsUsed: 99 })).toMatchObject({
      allowed: true,
      isUnlimited: true,
    });
  });

  it('computes AI usage and app stats accurately for the admin dashboard', () => {
    const refDate = new Date(2026, 11, 23); // 2026-12-23
    const ts = refDate.getTime();
    const alice = { ...createUserAccount('alice@example.com', ts), uploadsUsed: 5 };
    const bob = { ...createUserAccount('bob@example.com', ts - 86400_000 * 3), uploadsUsed: 2 };
    const admin = createUserAccount(ADMIN_EMAIL, ts);

    const events: UsageEvent[] = [
      {
        id: '1',
        timestamp: ts,
        date: '2026-12-23',
        userEmail: 'alice@example.com',
        type: 'photo_scan',
        model: 'gemini-3.5-flash-lite',
        tokensUsed: 320,
        groundedRatio: 0.96,
      },
      {
        id: '2',
        timestamp: ts,
        date: '2026-12-23',
        userEmail: 'bob@example.com',
        type: 'photo_scan',
        model: 'gemini-3.5-flash-lite',
        tokensUsed: 400,
        groundedRatio: 0.92,
      },
      {
        id: '3',
        timestamp: ts,
        date: '2026-12-23',
        userEmail: 'alice@example.com',
        type: 'meal_logged',
        sourceMethod: 'photo',
      },
      {
        id: '4',
        timestamp: ts,
        date: '2026-12-23',
        userEmail: 'bob@example.com',
        type: 'meal_logged',
        sourceMethod: 'search',
      },
    ];

    const stats = computeAdminStats([alice, bob, admin], events, refDate);
    expect(stats.totalUsers).toBe(3);
    expect(stats.usersAtUploadLimit).toBe(1);
    expect(stats.totalPhotoScans).toBe(2);
    expect(stats.totalTokensUsed).toBe(720);
    expect(stats.avgTokensPerScan).toBe(360);
    expect(stats.avgGroundedRatio).toBe(0.94);
    expect(stats.totalMealsLogged).toBe(2);
    expect(stats.mealsByMethod.photo).toBe(1);
    expect(stats.mealsByMethod.search).toBe(1);
    expect(stats.scansByModel['gemini-3.5-flash-lite']).toEqual({ scans: 2, tokens: 720 });
  });
});
