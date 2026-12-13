import type { PrismaClient } from '#lib/server/generated/prisma/client.ts';
import type { DayKey } from '#lib/common/time.ts';
import type { WarpaintDaily, WarpaintSelection } from '#lib/features/games/warpaint/model.server.ts';

export function createWarpaintRepository(db: Pick<PrismaClient, 'dailyWarpaint'>) {
	const date = (day: DayKey) => new Date(`${day}T00:00:00.000Z`);
	const project = (row: WarpaintDaily): WarpaintDaily => ({ name: row.name, hasWon: row.hasWon });
	return {
		async findDaily(day: DayKey): Promise<WarpaintDaily | null> {
			const row = await db.dailyWarpaint.findUnique({ where: { selectedAt: date(day) } });
			return row ? project(row) : null;
		},
		async saveDaily(day: DayKey, selection: WarpaintSelection): Promise<WarpaintDaily> {
			const selectedAt = date(day);
			return project(
				await db.dailyWarpaint.upsert({
					where: { selectedAt },
					create: { selectedAt, ...selection },
					update: { selectedAt }
				})
			);
		},
		async incrementWins(day: DayKey): Promise<void> {
			await db.dailyWarpaint.update({
				where: { selectedAt: date(day) },
				data: { hasWon: { increment: 1 } }
			});
		}
	};
}
