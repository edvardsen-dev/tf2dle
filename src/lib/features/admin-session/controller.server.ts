import { dev } from '$app/env';
import { ADMIN_PASSWORD } from '$app/env/private';
import type { Cookies } from '@sveltejs/kit';
import { error, redirect } from '@sveltejs/kit';
import { ADMIN_COOKIE_NAME, ADMIN_COOKIE_MAX_AGE } from '#lib/features/admin-session/contracts.ts';
import { createAdminSession } from '#lib/features/admin-session/create/dependencies.server.ts';
import { verifyAdminSession } from '#lib/features/admin-session/verify/dependencies.server.ts';
import { verifyAdminPassword } from '#lib/features/admin-session/verify-password/dependencies.server.ts';

export { ADMIN_COOKIE_NAME };

export function getAdminPassword() {
	const password = ADMIN_PASSWORD;

	return password && password.trim().length > 0 ? password : null;
}

export function isAdminEnabled(password = getAdminPassword()) {
	return Boolean(password);
}

export function isValidAdminPassword(input: string, expectedPassword: string | null) {
	return verifyAdminPassword.execute({ password: input, expected: expectedPassword });
}

export function isAdminAuthenticated(cookies: Cookies, password = getAdminPassword()) {
	return verifyAdminSession.execute({ token: cookies.get(ADMIN_COOKIE_NAME), password });
}

export function setAdminSessionCookie(cookies: Cookies, password: string) {
	cookies.delete(ADMIN_COOKIE_NAME, { path: '/admin' });
	cookies.set(ADMIN_COOKIE_NAME, createAdminSession.execute(password), {
		// /admin pages and /api/admin endpoints need the same session, so '/' is their shared path.
		// The cookie is sent site-wide, but only admin routes validate and use it.
		path: '/',
		httpOnly: true,
		sameSite: 'strict',
		secure: !dev,
		maxAge: ADMIN_COOKIE_MAX_AGE
	});
}

export function clearAdminSessionCookie(cookies: Cookies) {
	cookies.delete(ADMIN_COOKIE_NAME, { path: '/admin' });
	cookies.delete(ADMIN_COOKIE_NAME, {
		path: '/'
	});
}

export function requireAdmin(cookies: Cookies) {
	const password = getAdminPassword();
	if (!isAdminEnabled(password)) error(404, 'Not found');
	if (!isAdminAuthenticated(cookies, password)) redirect(303, '/admin/login');
}
