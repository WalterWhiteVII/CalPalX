import { describe, expect, it } from 'vitest';
import {
  ADMIN_EMAIL,
  authenticateWithPin,
  computeAdminStats,
  createUserAccount,
  DEFAULT_UPLOAD_LIMIT,
  getUploadQuotaStatus,
  isAdminUsername,
  isValidPin,
  isValidUsername,
  resetAccountPin,
} from './auth';
import { UsageEvent, UserAccount } from '../types';

describe('username + 4-digit PIN auth, easy reset, 5-upload quota, and admin analytics', () => {
  it('validates usernames, PINs, and admin accounts case-insensitively', () => {
    expect(isValidUsername('alex99')).toBe(true);
    expect(isValidUsername('varunm0594@gmail.com')).toBe(true);
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidPin('4821')).toBe(true);
    expect(isValidPin('12')).toBe(false);
    expect(isValidPin('abcd')).toBe(false);

    expect(isAdminUsername('VarunM0594@Gmail.com')).toBe(true);
    expect(isAdminUsername('varunm0594')).toBe(true);
    expect(isAdminUsername('alex99')).toBe(false);
  });

  it('creates a new account, verifies PIN on return, and supports easy PIN reset', () => {
    const accounts: Record<string, UserAccount> = {};

    // First sign-in creates account
    const created = authenticateWithPin(accounts, 'alex', '1234', 1000);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.isNewUser).toBe(true);
    expect(created.account.uploadLimit).toBe(DEFAULT_UPLOAD_LIMIT);

    // Wrong PIN fails
    const wrong = authenticateWithPin(created.accounts, 'alex', '9999', 2000);
    expect(wrong.ok).toBe(false);

    // Correct PIN succeeds
    const right = authenticateWithPin(created.accounts, 'alex', '1234', 3000);
    expect(right.ok).toBe(true);

    // Easy PIN reset updates PIN immediately
    const reset = resetAccountPin(created.accounts, 'alex', '5678', 4000);
    expect(reset.ok).toBe(true);
    if (!reset.ok) return;

    // Old PIN rejected, new PIN accepted
    expect(authenticateWithPin(reset.accounts, 'alex', '1234', 5000).ok).toBe(false);
    expect(authenticateWithPin(reset.accounts, 'alex', '5678', 6000).ok).toBe(true);
  });

  it('enforces the 5-upload limit for regular users and unlimited for admin', () => {
    const user = createUserAccount('testuser', '1111');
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

    const admin = createUserAccount(ADMIN_EMAIL, '0000');
    expect(admin.role).toBe('admin');
    expect(getUploadQuotaStatus({ ...admin, uploadsUsed: 99 })).toMatchObject({
      allowed: true,
      isUnlimited: true,
    });
  });

  it('computes AI usage and app stats accurately for the admin dashboard', () => {
    const refDate = new Date(2026, 11, 23);
    const ts = refDate.getTime();
    const alice = { ...createUserAccount('alice', '1111', ts), uploadsUsed: 5 };
    const bob = { ...createUserAccount('bob', '2222', ts - 86400_000 * 3), uploadsUsed: 2 };
    const admin = createUserAccount(ADMIN_EMAIL, '9999', ts);

    const events: UsageEvent[] = [
      {
        id: '1',
        timestamp: ts,
        date: '2026-12-23',
        username: 'alice',
        type: 'photo_scan',
        model: 'gemini-3.5-flash-lite',
        tokensUsed: 320,
        groundedRatio: 0.96,
      },
      {
        id: '2',
        timestamp: ts,
        date: '2026-12-23',
        username: 'bob',
        type: 'photo_scan',
        model: 'gemini-3.5-flash-lite',
        tokensUsed: 400,
        groundedRatio: 0.92,
      },
      {
        id: '3',
        timestamp: ts,
        date: '2026-12-23',
        username: 'alice',
        type: 'meal_logged',
        sourceMethod: 'photo',
      },
      {
        id: '4',
        timestamp: ts,
        date: '2026-12-23',
        username: 'bob',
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
