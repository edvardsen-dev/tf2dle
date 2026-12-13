import { beforeEach, expect, it, vi } from 'vitest';
import type { Cookies } from '@sveltejs/kit';

const state = vi.hoisted(() => ({ password: 'secret', authenticated: false }));
vi.mock('$app/env/private', () => ({
	get ADMIN_PASSWORD() {
		return state.password;
	}
}));
vi.mock('$app/env', () => ({ dev: false }));
vi.mock('#lib/features/admin-session/create/dependencies.server.ts', () => ({
	createAdminSession: { execute: () => 'signed-session' }
}));
vi.mock('#lib/features/admin-session/verify/dependencies.server.ts', () => ({
	verifyAdminSession: { execute: () => state.authenticated }
}));

import {
	requireAdmin,
	setAdminSessionCookie,
	clearAdminSessionCookie
} from '#lib/features/admin-session/controller.server.ts';

beforeEach(() => {
	state.password = 'secret';
	state.authenticated = false;
});

function cookies() {
	return { get: vi.fn(), set: vi.fn(), delete: vi.fn() };
}

it('returns 404 when disabled and redirects unauthenticated requests', () => {
	const cookieJar = cookies() as unknown as Cookies;
	state.password = '';
	expect(() => requireAdmin(cookieJar)).toThrow(expect.objectContaining({ status: 404 }));
	state.password = 'secret';
	expect(() => requireAdmin(cookieJar)).toThrow(
		expect.objectContaining({ status: 303, location: '/admin/login' })
	);
	state.authenticated = true;
	expect(() => requireAdmin(cookieJar)).not.toThrow();
});

it('retains the root cookie contract and clears the legacy path on login', () => {
	const jar = cookies();
	setAdminSessionCookie(jar as unknown as Cookies, 'secret');
	expect(jar.delete).toHaveBeenCalledWith('tf2dle_admin', { path: '/admin' });
	expect(jar.set).toHaveBeenCalledWith('tf2dle_admin', 'signed-session', {
		path: '/',
		httpOnly: true,
		sameSite: 'strict',
		secure: true,
		maxAge: 604800
	});
});

it('clears both cookie paths on logout', () => {
	const jar = cookies();
	clearAdminSessionCookie(jar as unknown as Cookies);
	expect(jar.delete.mock.calls).toEqual([
		['tf2dle_admin', { path: '/admin' }],
		['tf2dle_admin', { path: '/' }]
	]);
});
