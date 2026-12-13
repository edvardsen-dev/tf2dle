import { CreateAdminSessionService } from '#lib/features/admin-session/create/service.server.ts';
import { VerifyAdminSessionService } from '#lib/features/admin-session/verify/service.server.ts';
import { VerifyAdminPasswordService } from '#lib/features/admin-session/verify-password/service.server.ts';
import { safeCompare, signAdminSessionTimestamp } from '#lib/features/admin-session/crypto.server.ts';
import { expect, test } from 'vitest';

const createAdminSessionToken = (password: string, issuedAt: number) =>
	new CreateAdminSessionService({ now: () => issuedAt, sign: signAdminSessionTimestamp }).execute(
		password
	);
const isValidAdminPassword = (password: string, expected: string | null) =>
	new VerifyAdminPasswordService(safeCompare).execute({ password, expected });
const isValidAdminSessionToken = (
	token: string | undefined,
	password: string | null,
	now: number
) =>
	new VerifyAdminSessionService({
		now: () => now,
		sign: signAdminSessionTimestamp,
		compare: safeCompare
	}).execute({ token, password });

test('validates admin password directly', () => {
	const password = 'correct horse battery staple';

	expect(isValidAdminPassword(password, password)).toBe(true);
	expect(isValidAdminPassword('wrong', password)).toBe(false);
	expect(isValidAdminPassword(password, null)).toBe(false);
});

test('validates signed admin session tokens', () => {
	const password = 'correct horse battery staple';
	const issuedAt = Date.UTC(2026, 6, 26, 12);
	const token = createAdminSessionToken(password, issuedAt);
	const laterToken = createAdminSessionToken(password, issuedAt + 1000);

	expect(token).not.toBe(laterToken);
	expect(isValidAdminSessionToken(token, password, issuedAt)).toBe(true);
	expect(isValidAdminSessionToken('wrong-token', password, issuedAt)).toBe(false);
	expect(isValidAdminSessionToken(token, 'wrong-password', issuedAt)).toBe(false);
});

test('rejects tampered, future, and expired admin session tokens', () => {
	const password = 'correct horse battery staple';
	const issuedAt = Date.UTC(2026, 6, 26, 12);
	const token = createAdminSessionToken(password, issuedAt);
	const [timestamp, signature] = token.split('.');

	expect(isValidAdminSessionToken(`${timestamp}0.${signature}`, password, issuedAt)).toBe(false);
	expect(isValidAdminSessionToken(token, password, issuedAt - 1)).toBe(false);
	expect(isValidAdminSessionToken(token, password, issuedAt + 60 * 60 * 24 * 7 * 1000)).toBe(true);
	expect(isValidAdminSessionToken(token, password, issuedAt + 60 * 60 * 24 * 7 * 1000 + 1)).toBe(
		false
	);
});
