import type { PrismaClient } from '#lib/server/generated/prisma/client.ts';
import type { DayKey } from '#lib/common/time.ts';
import type { WeaponDaily, WeaponSelection } from '#lib/features/games/weapon/model.server.ts';

export function createWeaponRepository(db: Pick<PrismaClient, 'dailyWeapons'>) {
	const date = (day: DayKey) => new Date(`${day}T00:00:00.000Z`);
	const project = (row: WeaponDaily): WeaponDaily => ({ name: row.name, hasWon: row.hasWon });
	return {
		async findDaily(day: DayKey): Promise<WeaponDaily | null> {
			const row = await db.dailyWeapons.findFirst({ where: { selectedAt: date(day) } });
			return row ? project(row) : null;
		},
		async saveDaily(day: DayKey, selection: WeaponSelection): Promise<WeaponDaily> {
			return project(
				await db.dailyWeapons.create({ data: { selectedAt: date(day), ...selection } })
			);
		},
		async incrementWins(day: DayKey): Promise<void> {
			await db.dailyWeapons.updateMany({
				where: { selectedAt: date(day) },
				data: { hasWon: { increment: 1 } }
			});
		}
	};
}
