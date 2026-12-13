import type { PrismaClient } from '#lib/server/generated/prisma/client.ts';
import type { DayKey } from '#lib/common/time.ts';
import type { MapDaily, MapSelection } from '#lib/features/games/map/model.server.ts';

export function createMapRepository(db: Pick<PrismaClient, 'dailyMaps'>) {
	const date = (day: DayKey) => new Date(`${day}T00:00:00.000Z`);
	const project = (row: MapDaily): MapDaily => ({
		name: row.name,
		startingPosX: row.startingPosX,
		startingPosY: row.startingPosY,
		hasWon: row.hasWon
	});
	return {
		async findDaily(day: DayKey): Promise<MapDaily | null> {
			const row = await db.dailyMaps.findFirst({ where: { selectedAt: date(day) } });
			return row ? project(row) : null;
		},
		async saveDaily(day: DayKey, selection: MapSelection): Promise<MapDaily> {
			return project(await db.dailyMaps.create({ data: { selectedAt: date(day), ...selection } }));
		},
		async incrementWins(day: DayKey): Promise<void> {
			await db.dailyMaps.updateMany({
				where: { selectedAt: date(day) },
				data: { hasWon: { increment: 1 } }
			});
		}
	};
}
