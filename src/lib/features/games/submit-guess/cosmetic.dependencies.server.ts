import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now, formatTimestamp } from '#lib/features/games/common/runtime.server.ts';
import { cosmeticCatalog } from '#lib/features/games/repositories/catalogs/cosmetic.server.ts';
import { createCosmeticRepository } from '#lib/features/games/repositories/cosmetic.prisma.server.ts';
import { selectCosmetic } from '#lib/features/games/cosmetic/select-answer.server.ts';
import { logCosmeticSelection } from '#lib/features/games/cosmetic/selection-log.server.ts';
import { compareCosmetic } from '#lib/features/games/submit-guess/cosmetic.server.ts';
import { SubmitGuessService } from '#lib/features/games/submit-guess/service.server.ts';
import { recordGameGuess } from '#lib/features/metrics/record-guess/dependencies.server.ts';

export const submitCosmeticGuessService = new SubmitGuessService({
	repo: createCosmeticRepository(db),
	choose: () => selectCosmetic(cosmeticCatalog, getRandomItem),
	compare: (input, daily) => compareCosmetic(input, daily, cosmeticCatalog),
	now,
	formatTimestamp,
	metrics: { recordGuess: (event) => recordGameGuess.execute(event) },
	mode: 'cosmetic',
	onSelected: logCosmeticSelection
});
