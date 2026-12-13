import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now, formatTimestamp } from '#lib/features/games/common/runtime.server.ts';
import { weaponCatalog } from '#lib/features/games/repositories/catalogs/weapon.server.ts';
import { createWeaponRepository } from '#lib/features/games/repositories/weapon.prisma.server.ts';
import { selectWeapon } from '#lib/features/games/weapon/select-answer.server.ts';
import { logWeaponSelection } from '#lib/features/games/weapon/selection-log.server.ts';
import { compareWeapon } from '#lib/features/games/submit-guess/weapon.server.ts';
import { SubmitGuessService } from '#lib/features/games/submit-guess/service.server.ts';
import { recordGameGuess } from '#lib/features/metrics/record-guess/dependencies.server.ts';

export const submitWeaponGuessService = new SubmitGuessService({
	repo: createWeaponRepository(db),
	choose: () => selectWeapon(weaponCatalog, getRandomItem),
	compare: (input, daily) => compareWeapon(input, daily, weaponCatalog),
	now,
	formatTimestamp,
	metrics: { recordGuess: (event) => recordGameGuess.execute(event) },
	mode: 'weapon',
	onSelected: logWeaponSelection
});
