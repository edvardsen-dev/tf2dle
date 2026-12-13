import { beforeEach, expect, it, vi } from 'vitest';

const deps = vi.hoisted(() => ({
	requireAdmin: vi.fn(),
	getDashboard: vi.fn(),
	getLogging: vi.fn(),
	setLogging: vi.fn(),
	getNotification: vi.fn(),
	update: vi.fn(),
	setActive: vi.fn(),
	clearCookie: vi.fn()
}));
vi.mock('#lib/features/admin-session/controller.server.ts', () => ({
	requireAdmin: deps.requireAdmin,
	clearAdminSessionCookie: deps.clearCookie
}));
vi.mock('#lib/features/metrics/get-dashboard/dependencies.server.ts', () => ({
	getDashboard: { execute: deps.getDashboard }
}));
vi.mock('#lib/features/metrics/get-logging/dependencies.server.ts', () => ({
	getMetricsLogging: { execute: deps.getLogging }
}));
vi.mock('#lib/features/metrics/set-logging/dependencies.server.ts', () => ({
	setMetricsLogging: { execute: deps.setLogging }
}));
vi.mock('#lib/features/notifications/get-admin/dependencies.server.ts', () => ({
	getAdminNotification: { execute: deps.getNotification }
}));
vi.mock('#lib/features/notifications/update/dependencies.server.ts', () => ({
	updateNotification: { execute: deps.update }
}));
vi.mock('#lib/features/notifications/set-active/dependencies.server.ts', () => ({
	setNotificationActive: { execute: deps.setActive }
}));

import {
	load as dashboardLoad,
	actions as dashboardActions
} from '../../../../src/routes/admin/+page.server';
import { load as logsLoad } from '../../../../src/routes/admin/logs/+page.server';
import {
	load as notificationLoad,
	actions as notificationActions
} from '../../../../src/routes/admin/notification/+page.server';

beforeEach(() => {
	vi.resetAllMocks();
});

it.each([
	['dashboard load', dashboardLoad],
	['logs load', logsLoad],
	['notification load', notificationLoad],
	['set logging', dashboardActions.setMetricsLogging],
	['logout', dashboardActions.logout],
	['update notification', notificationActions.update],
	['set active', notificationActions.setActiveState]
] as const)('checks authorization before %s touches protected data', async (_name, handler) => {
	const denied = { status: 303, location: '/admin/login' };
	deps.requireAdmin.mockImplementation(() => {
		throw denied;
	});
	const cookies = {};
	const request = { formData: vi.fn() };
	await expect(handler({ cookies, request } as never)).rejects.toEqual(denied);
	expect(deps.requireAdmin).toHaveBeenCalledWith(cookies);
	expect(request.formData).not.toHaveBeenCalled();
	for (const operation of [
		deps.getDashboard,
		deps.getLogging,
		deps.setLogging,
		deps.getNotification,
		deps.update,
		deps.setActive,
		deps.clearCookie
	])
		expect(operation).not.toHaveBeenCalled();
});
