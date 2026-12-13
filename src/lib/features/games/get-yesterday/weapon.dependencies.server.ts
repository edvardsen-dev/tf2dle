import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now } from '#lib/features/games/common/runtime.server.ts';
import { weaponCatalog } from '#lib/features/games/repositories/catalogs/weapon.server.ts';
import { createWeaponRepository } from '#lib/features/games/repositories/weapon.prisma.server.ts';
import { selectWeapon } from '#lib/features/games/weapon/select-answer.server.ts';
import { logWeaponSelection } from '#lib/features/games/weapon/selection-log.server.ts';
import { GetYesterdayService } from '#lib/features/games/get-yesterday/service.server.ts';

export const getYesterdayWeaponService = new GetYesterdayService({
	repo: createWeaponRepository(db),
	choose: () => selectWeapon(weaponCatalog, getRandomItem),
	now,
	onSelected: logWeaponSelection
});
