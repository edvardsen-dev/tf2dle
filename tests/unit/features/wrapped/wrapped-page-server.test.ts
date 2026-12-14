import { afterEach, expect, it, vi } from 'vitest';

const execute = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('#lib/features/metrics/record-page-view/dependencies.server.ts', () => ({
	recordPageView: { execute }
}));

const { load } = await import('../../../../src/routes/(app)/wrapped/+page.server.ts');

afterEach(() => {
	vi.useRealTimers();
	execute.mockClear();
});

it('records a wrapped view in December', async () => {
	vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00Z') });
	await load();
	expect(execute).toHaveBeenCalledWith('/wrapped');
});

it('does not record views outside December', async () => {
	vi.useFakeTimers({ now: new Date('2027-01-01T00:00:00Z') });
	await load();
	expect(execute).not.toHaveBeenCalled();
});
