import type { PrismaClient } from '#lib/server/generated/prisma/client.ts';
import type { DayKey } from '#lib/common/time.ts';
import type { UnusualDaily, UnusualSelection } from '#lib/features/games/unusual/model.server.ts';

export function createUnusualRepository(db: Pick<PrismaClient, 'dailyUnusuals'>) {
	const date = (day: DayKey) => new Date(`${day}T00:00:00.000Z`);
	const project = (row: UnusualDaily): UnusualDaily => ({
		name: row.name,
		thumbnail: row.thumbnail,
		rotation: row.rotation,
		series: row.series,
		hasWon: row.hasWon
	});
	return {
		async findDaily(day: DayKey): Promise<UnusualDaily | null> {
			const row = await db.dailyUnusuals.findFirst({ where: { selectedAt: date(day) } });
			return row ? project(row) : null;
		},
		async saveDaily(day: DayKey, selection: UnusualSelection): Promise<UnusualDaily> {
			return project(
				await db.dailyUnusuals.create({ data: { selectedAt: date(day), ...selection } })
			);
		},
		async incrementWins(day: DayKey): Promise<void> {
			await db.dailyUnusuals.updateMany({
				where: { selectedAt: date(day) },
				data: { hasWon: { increment: 1 } }
			});
		}
	};
}
