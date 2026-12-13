import { createHmac, timingSafeEqual } from 'node:crypto';

export function signAdminSessionTimestamp(timestamp: string, password: string) {
	return createHmac('sha256', password).update(`tf2dle-admin-session:${timestamp}`).digest('hex');
}

export function safeCompare(
	actual: string | undefined | null,
	expected: string | undefined | null
) {
	if (!actual || !expected) return false;
	const a = Buffer.from(actual, 'utf8');
	const b = Buffer.from(expected, 'utf8');
	return a.length === b.length && timingSafeEqual(a, b);
}
