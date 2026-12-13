import { expect, it, vi } from 'vitest';
import type { PrismaClient } from '#lib/server/generated/prisma/client.ts';
import { createMetricsRepository } from '#lib/features/metrics/repositories/metrics.prisma.server.ts';

function setup() {
	const db = {
		adminSettings: { findUnique: vi.fn(), upsert: vi.fn() },
		dailyGameModeMetrics: { upsert: vi.fn() },
		dailyPageMetrics: { upsert: vi.fn() }
	};
	return {
		db,
		repo: createMetricsRepository(
			db as unknown as Pick<
				PrismaClient,
				'adminSettings' | 'dailyGameModeMetrics' | 'dailyPageMetrics'
			>
		)
	};
}

it('defaults missing settings to enabled and always writes row 1', async () => {
	const { db, repo } = setup();
	db.adminSettings.findUnique.mockResolvedValue(null);
	await expect(repo.isLoggingEnabled()).resolves.toBe(true);
	expect(db.adminSettings.findUnique).toHaveBeenCalledWith({
		where: { id: 1 },
		select: { metricsLoggingEnabled: true }
	});
	db.adminSettings.upsert.mockResolvedValue({ metricsLoggingEnabled: false });
	await expect(repo.setLoggingEnabled(false)).resolves.toBe(false);
	expect(db.adminSettings.upsert).toHaveBeenCalledWith({
		where: { id: 1 },
		create: { id: 1, metricsLoggingEnabled: false },
		update: { metricsLoggingEnabled: false },
		select: { metricsLoggingEnabled: true }
	});
});

it('uses the supplied day and mode unique key for atomic increments', async () => {
	const { db, repo } = setup();
	await repo.upsertGuess({
		day: '2026-10-18',
		mode: 'warpaint',
		starts: 0,
		guesses: 1,
		wins: 1,
		totalGuessesToWin: 4
	});
	const date = new Date('2026-10-18T00:00:00.000Z');
	expect(db.dailyGameModeMetrics.upsert).toHaveBeenCalledWith({
		where: { date_gameMode: { date, gameMode: 'warpaint' } },
		create: { date, gameMode: 'warpaint', starts: 0, guesses: 1, wins: 1, totalGuessesToWin: 4 },
		update: {
			starts: { increment: 0 },
			guesses: { increment: 1 },
			wins: { increment: 1 },
			totalGuessesToWin: { increment: 4 }
		}
	});
});

it('records page views with the existing day/path key', async () => {
	const { db, repo } = setup();
	await repo.upsertPageView('2026-10-18', '/patch-notes');
	const date = new Date('2026-10-18T00:00:00.000Z');
	expect(db.dailyPageMetrics.upsert).toHaveBeenCalledWith({
		where: { date_path: { date, path: '/patch-notes' } },
		create: { date, path: '/patch-notes', views: 1 },
		update: { views: { increment: 1 } }
	});
});
