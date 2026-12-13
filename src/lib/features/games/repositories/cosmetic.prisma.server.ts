import type { PrismaClient } from '#lib/server/generated/prisma/client.ts';
import type { DayKey } from '#lib/common/time.ts';
import type { CosmeticDaily, CosmeticSelection } from '#lib/features/games/cosmetic/model.server.ts';

export function createCosmeticRepository(db: Pick<PrismaClient, 'dailyCosmetics'>) {
	const date = (day: DayKey) => new Date(`${day}T00:00:00.000Z`);
	const project = (row: CosmeticDaily): CosmeticDaily => ({
		name: row.name,
		thumbnail: row.thumbnail,
		rotation: row.rotation,
		usedBy: row.usedBy,
		hasWon: row.hasWon
	});
	return {
		async findDaily(day: DayKey): Promise<CosmeticDaily | null> {
			const row = await db.dailyCosmetics.findFirst({ where: { selectedAt: date(day) } });
			return row ? project(row) : null;
		},
		async saveDaily(day: DayKey, selection: CosmeticSelection): Promise<CosmeticDaily> {
			return project(
				await db.dailyCosmetics.create({ data: { selectedAt: date(day), ...selection } })
			);
		},
		async incrementWins(day: DayKey): Promise<void> {
			await db.dailyCosmetics.updateMany({
				where: { selectedAt: date(day) },
				data: { hasWon: { increment: 1 } }
			});
		}
	};
}
