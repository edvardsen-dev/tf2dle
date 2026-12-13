import type { PrismaClient } from '#lib/server/generated/prisma/client.ts';
import type { DayKey } from '#lib/common/time.ts';
import type {
	WeaponTwoDaily,
	WeaponTwoSelection
} from '#lib/features/games/weapon-two/model.server.ts';

export function createWeaponTwoRepository(db: Pick<PrismaClient, 'dailyWeaponsTwo'>) {
	const date = (day: DayKey) => new Date(`${day}T00:00:00.000Z`);
	const project = (row: WeaponTwoDaily): WeaponTwoDaily => ({ name: row.name, hasWon: row.hasWon });
	return {
		async findDaily(day: DayKey): Promise<WeaponTwoDaily | null> {
			const row = await db.dailyWeaponsTwo.findFirst({ where: { selectedAt: date(day) } });
			return row ? project(row) : null;
		},
		async saveDaily(day: DayKey, selection: WeaponTwoSelection): Promise<WeaponTwoDaily> {
			return project(
				await db.dailyWeaponsTwo.create({ data: { selectedAt: date(day), ...selection } })
			);
		},
		async incrementWins(day: DayKey): Promise<void> {
			await db.dailyWeaponsTwo.updateMany({
				where: { selectedAt: date(day) },
				data: { hasWon: { increment: 1 } }
			});
		}
	};
}
