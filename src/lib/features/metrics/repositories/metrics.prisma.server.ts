import type { PrismaClient } from '#lib/server/generated/prisma/client.ts';
import type { GuessMetricRow } from '#lib/features/metrics/record-guess/service.server.ts';

export function createMetricsRepository(
	db: Pick<PrismaClient, 'adminSettings' | 'dailyGameModeMetrics' | 'dailyPageMetrics'>
) {
	return {
		async isLoggingEnabled() {
			const settings = await db.adminSettings.findUnique({
				where: { id: 1 },
				select: { metricsLoggingEnabled: true }
			});
			return settings?.metricsLoggingEnabled ?? true;
		},
		async setLoggingEnabled(enabled: boolean) {
			const settings = await db.adminSettings.upsert({
				where: { id: 1 },
				create: { id: 1, metricsLoggingEnabled: enabled },
				update: { metricsLoggingEnabled: enabled },
				select: { metricsLoggingEnabled: true }
			});
			return settings.metricsLoggingEnabled;
		},
		async upsertGuess(row: GuessMetricRow) {
			const date = new Date(`${row.day}T00:00:00.000Z`);
			const { starts, guesses, wins, totalGuessesToWin } = row;
			await db.dailyGameModeMetrics.upsert({
				where: { date_gameMode: { date, gameMode: row.mode } },
				create: { date, gameMode: row.mode, starts, guesses, wins, totalGuessesToWin },
				update: {
					starts: { increment: starts },
					guesses: { increment: guesses },
					wins: { increment: wins },
					totalGuessesToWin: { increment: totalGuessesToWin }
				}
			});
		},
		async upsertPageView(day: string, path: string) {
			const date = new Date(`${day}T00:00:00.000Z`);
			await db.dailyPageMetrics.upsert({
				where: { date_path: { date, path } },
				create: { date, path, views: 1 },
				update: { views: { increment: 1 } }
			});
		},
		findGameRows(start: Date, end: Date) {
			return db.dailyGameModeMetrics.findMany({
				where: { date: { gte: start, lt: end } },
				orderBy: [{ date: 'asc' }, { gameMode: 'asc' }]
			});
		},
		findPageRows(start: Date, end: Date) {
			return db.dailyPageMetrics.findMany({
				where: { date: { gte: start, lt: end } },
				orderBy: [{ date: 'asc' }, { path: 'asc' }]
			});
		}
	};
}
