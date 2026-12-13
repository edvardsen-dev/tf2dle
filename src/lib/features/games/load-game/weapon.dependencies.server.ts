import { db } from '#lib/server/prisma.ts';
import { now } from '#lib/features/games/common/runtime.server.ts';
import { weaponCatalog } from '#lib/features/games/repositories/catalogs/weapon.server.ts';
import { createWeaponRepository } from '#lib/features/games/repositories/weapon.prisma.server.ts';
import { LoadWeaponGameService } from '#lib/features/games/load-game/weapon-service.server.ts';

export const loadWeaponGameService = new LoadWeaponGameService({
	repo: createWeaponRepository(db),
	catalog: weaponCatalog,
	now
});
