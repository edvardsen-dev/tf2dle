import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now } from '#lib/features/games/common/runtime.server.ts';
import { weaponCatalog } from '#lib/features/games/repositories/catalogs/weapon.server.ts';
import { createWeaponTwoRepository } from '#lib/features/games/repositories/weapon-two.prisma.server.ts';
import { selectWeaponTwo } from '#lib/features/games/weapon-two/select-answer.server.ts';
import { logWeaponTwoSelection } from '#lib/features/games/weapon-two/selection-log.server.ts';
import { LoadWeaponTwoGameService } from '#lib/features/games/load-game/weapon-two-service.server.ts';

export const loadWeaponTwoGameService = new LoadWeaponTwoGameService({
	repo: createWeaponTwoRepository(db),
	catalog: weaponCatalog,
	choose: () => selectWeaponTwo(weaponCatalog, getRandomItem),
	now,
	onSelected: logWeaponTwoSelection
});
