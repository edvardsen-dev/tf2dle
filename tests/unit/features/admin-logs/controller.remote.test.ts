// @vitest-environment node
// Remote functions only compile as server code in the Node environment.
import { beforeEach, expect, it, vi } from 'vitest';

const deps = vi.hoisted(() => ({
	getRequestEvent: vi.fn(),
	requireAdmin: vi.fn(),
	execute: vi.fn()
}));

vi.mock('$app/server', () => ({
	getRequestEvent: deps.getRequestEvent,
	// SvelteKit checks that every export of a .remote.ts file is tagged as a remote function.
	query: (_schema: unknown, callback: (...args: unknown[]) => unknown) =>
		Object.assign((...args: unknown[]) => callback(...args), { __: { type: 'query' } })
}));
vi.mock('#lib/features/admin-session/controller.server.ts', () => ({
	requireAdmin: deps.requireAdmin
}));
vi.mock('#lib/features/admin-logs/list/dependencies.server.ts', () => ({
	listAdminLogsService: { execute: deps.execute }
}));

import { listAdminLogs } from '#lib/features/admin-logs/list/controller.remote.ts';

beforeEach(() => {
	vi.resetAllMocks();
});

it('authorizes each call using its current request cookies', async () => {
	const firstCookies = { get: vi.fn() };
	const secondCookies = { get: vi.fn() };
	deps.getRequestEvent
		.mockReturnValueOnce({ cookies: firstCookies })
		.mockReturnValueOnce({ cookies: secondCookies });
	deps.execute.mockResolvedValue({ items: [], nextCursor: null, hasMore: false });
	await listAdminLogs({ limit: 30 });
	await listAdminLogs({ limit: 30, afterId: 80 });
	expect(deps.requireAdmin.mock.calls).toEqual([[firstCookies], [secondCookies]]);
	expect(deps.execute.mock.calls).toEqual([[{ limit: 30 }], [{ limit: 30, afterId: 80 }]]);
});

it('does not read logs when authorization fails', async () => {
	deps.getRequestEvent.mockReturnValue({ cookies: {} });
	const redirect = { status: 303, location: '/admin/login' };
	deps.requireAdmin.mockImplementation(() => {
		throw redirect;
	});
	expect(() => listAdminLogs({})).toThrow(redirect);
	expect(deps.execute).not.toHaveBeenCalled();
});
