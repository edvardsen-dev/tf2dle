import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now, formatTimestamp } from '#lib/features/games/common/runtime.server.ts';
import { weaponCatalog } from '#lib/features/games/repositories/catalogs/weapon.server.ts';
import { createWeaponTwoRepository } from '#lib/features/games/repositories/weapon-two.prisma.server.ts';
import { selectWeaponTwo } from '#lib/features/games/weapon-two/select-answer.server.ts';
import { logWeaponTwoSelection } from '#lib/features/games/weapon-two/selection-log.server.ts';
import { compareWeaponTwo } from '#lib/features/games/submit-guess/weapon-two.server.ts';
import { SubmitGuessService } from '#lib/features/games/submit-guess/service.server.ts';
import { recordGameGuess } from '#lib/features/metrics/record-guess/dependencies.server.ts';

export const submitWeaponTwoGuessService = new SubmitGuessService({
	repo: createWeaponTwoRepository(db),
	choose: () => selectWeaponTwo(weaponCatalog, getRandomItem),
	compare: (input, daily) => compareWeaponTwo(input, daily, weaponCatalog),
	now,
	formatTimestamp,
	metrics: { recordGuess: (event) => recordGameGuess.execute(event) },
	mode: 'weapon-2',
	onSelected: logWeaponTwoSelection
});
