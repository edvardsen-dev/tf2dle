import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import AdminLogs from '../../../../src/routes/admin/logs/AdminLogs.svelte';

const listAdminLogs = vi.hoisted(() => vi.fn());
const refresh = vi.hoisted(() => vi.fn());
// A real query is a promise with a refresh() that refetches it.
vi.mock('#lib/features/admin-logs/list/controller.remote.ts', () => ({
	listAdminLogs: (input: unknown) => Object.assign(Promise.resolve(listAdminLogs(input)), { refresh })
}));

let intersect: () => void;
const disconnect = vi.fn();

beforeEach(() => {
	vi.resetAllMocks();
	vi.stubGlobal('IntersectionObserver', class {
		constructor(callback: IntersectionObserverCallback) {
			intersect = () => callback([{ isIntersecting: true }] as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
		}
		observe() {}
		disconnect = disconnect;
	});
});

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const entry = (id: number) => ({ id, createdAt: '2026-10-18T12:00:00Z', event: 'selection', message: `Selected answer ${id}` });

it('uses the remote query cursor and preserves loaded entries through a failed page and retry', async () => {
	listAdminLogs.mockResolvedValueOnce({ items: [entry(10)], nextCursor: 10, hasMore: true });
	const { getByText, getByRole, queryByText } = render(AdminLogs);
	await waitFor(() => expect(getByText('Selected answer 10')).toBeTruthy());
	expect(listAdminLogs).toHaveBeenCalledWith({ limit: 30, afterId: null });
	listAdminLogs.mockRejectedValueOnce(new Error('Internal database details'));
	intersect();
	await waitFor(() => expect(getByRole('button', { name: 'Could not load logs. Retry' })).toBeTruthy());
	expect(getByText('Selected answer 10')).toBeTruthy();
	expect(queryByText('Internal database details')).toBeNull();
	listAdminLogs.mockResolvedValueOnce({ items: [entry(9)], nextCursor: 9, hasMore: false });
	await fireEvent.click(getByRole('button', { name: 'Could not load logs. Retry' }));
	await waitFor(() => expect(getByText('Selected answer 9')).toBeTruthy());
	expect(listAdminLogs).toHaveBeenLastCalledWith({ limit: 30, afterId: 10 });
	// SvelteKit caches the failed query, so the retry must refetch it.
	expect(refresh).toHaveBeenCalledOnce();
	expect(getByText('Selected answer 10')).toBeTruthy();
	expect(getByText('End of log list')).toBeTruthy();
});

it('blocks overlapping page requests and disconnects the observer on unmount', async () => {
	let resolve!: (page: { items: never[]; nextCursor: null; hasMore: false }) => void;
	listAdminLogs.mockReturnValue(new Promise((done) => { resolve = done; }));
	const { getByText, unmount } = render(AdminLogs);
	intersect();
	intersect();
	expect(listAdminLogs).toHaveBeenCalledOnce();
	expect(getByText('Loading older entries...')).toBeTruthy();
	resolve({ items: [], nextCursor: null, hasMore: false });
	await waitFor(() => expect(getByText('No log entries found.')).toBeTruthy());
	unmount();
	expect(disconnect).toHaveBeenCalledOnce();
});
