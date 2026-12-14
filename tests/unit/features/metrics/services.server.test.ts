import { expect, it, vi } from 'vitest';
import { RecordGameGuessService } from '#lib/features/metrics/record-guess/service.server.ts';
import { RecordPageViewService } from '#lib/features/metrics/record-page-view/service.server.ts';
import { GetDashboardService } from '#lib/features/metrics/get-dashboard/service.server.ts';
import { SetMetricsLoggingService } from '#lib/features/metrics/set-logging/service.server.ts';

it.each([
	[1, false, 1, 0, 0],
	[4, true, 0, 1, 4],
	['2', true, 0, 1, 2],
	[0, true, 1, 1, 1],
	[1.5, false, 1, 0, 0],
	[undefined, true, 1, 1, 1]
])(
	'records accepted attempt %s with its captured day',
	async (attempt, correct, starts, wins, totalGuessesToWin) => {
		const upsertGuess = vi.fn();
		const service = new RecordGameGuessService({
			repo: { isLoggingEnabled: async () => true, upsertGuess },
			onError: vi.fn()
		});
		await service.execute({
			mode: 'weapon-2',
			day: '2026-10-18',
			attempt,
			correct: Boolean(correct)
		});
		expect(upsertGuess).toHaveBeenCalledExactlyOnceWith({
			day: '2026-10-18',
			mode: 'weapon-2',
			starts,
			guesses: 1,
			wins,
			totalGuessesToWin
		});
	}
);

it('skips writes when metrics are disabled', async () => {
	const upsertGuess = vi.fn();
	const service = new RecordGameGuessService({
		repo: { isLoggingEnabled: async () => false, upsertGuess },
		onError: vi.fn()
	});
	await service.execute({ mode: 'map', day: '2026-10-18', attempt: 1, correct: true });
	expect(upsertGuess).not.toHaveBeenCalled();
});

it.each(['setting', 'write'])(
	'contains %s failures even if the error reporter throws',
	async (stage) => {
		const failure = new Error('offline');
		const onError = vi.fn(() => {
			throw new Error('logger offline');
		});
		const service = new RecordGameGuessService({
			repo: {
				isLoggingEnabled: async () => {
					if (stage === 'setting') throw failure;
					return true;
				},
				upsertGuess: async () => {
					throw failure;
				}
			},
			onError
		});
		await expect(
			service.execute({ mode: 'cosmetic', day: '2026-10-18', attempt: 9, correct: true })
		).resolves.toBeUndefined();
		expect(onError).toHaveBeenCalledWith('Could not record game metrics', failure);
	}
);

it('captures the page-view day before the setting lookup crosses midnight', async () => {
	let now = new Date('2026-10-18T23:59:59Z');
	const upsertPageView = vi.fn();
	const service = new RecordPageViewService({
		now: () => now,
		onError: vi.fn(),
		repo: {
			isLoggingEnabled: async () => {
				now = new Date('2026-10-19T00:00:00Z');
				return true;
			},
			upsertPageView
		}
	});
	await service.execute('/patch-notes');
	expect(upsertPageView).toHaveBeenCalledWith('2026-10-18', '/patch-notes');
});

it('uses one injected time for month bounds and dashboard aggregation', async () => {
	const findGameRows = vi.fn(async () => [
		{
			date: new Date('2026-10-01Z'),
			gameMode: 'weapon',
			starts: 2,
			guesses: 6,
			wins: 1,
			totalGuessesToWin: 4
		}
	]);
	const findPageRows = vi.fn(async () => [
		{ date: new Date('2026-10-01Z'), path: '/patch-notes', views: 3 },
		{ date: new Date('2026-10-02Z'), path: '/wrapped', views: 2 }
	]);
	const now = vi.fn(() => new Date('2026-10-18T23:59:59Z'));
	const result = await new GetDashboardService({
		repo: { findGameRows, findPageRows },
		now
	}).execute('2099-01');
	expect(now).toHaveBeenCalledOnce();
	expect(findGameRows).toHaveBeenCalledWith(new Date('2026-10-01Z'), new Date('2026-11-01Z'));
	expect(result.daily).toHaveLength(18);
	expect(result.kpis).toEqual({
		starts: 2,
		guesses: 6,
		wins: 1,
		solveRate: 0.5,
		averageGuessesToWin: 4,
		patchNotesViews: 3,
		wrappedViews: 2
	});
});

it('returns the saved logging setting', async () => {
	const setLoggingEnabled = vi.fn(async (enabled: boolean) => enabled);
	await expect(new SetMetricsLoggingService({ setLoggingEnabled }).execute(false)).resolves.toBe(
		false
	);
	expect(setLoggingEnabled).toHaveBeenCalledWith(false);
});
