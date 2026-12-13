import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now } from '#lib/features/games/common/runtime.server.ts';
import { cosmeticCatalog } from '#lib/features/games/repositories/catalogs/cosmetic.server.ts';
import { createCosmeticRepository } from '#lib/features/games/repositories/cosmetic.prisma.server.ts';
import { selectCosmetic } from '#lib/features/games/cosmetic/select-answer.server.ts';
import { logCosmeticSelection } from '#lib/features/games/cosmetic/selection-log.server.ts';
import { LoadCosmeticGameService } from '#lib/features/games/load-game/cosmetic-service.server.ts';

export const loadCosmeticGameService = new LoadCosmeticGameService({
	repo: createCosmeticRepository(db),
	catalog: cosmeticCatalog,
	choose: () => selectCosmetic(cosmeticCatalog, getRandomItem),
	now,
	onSelected: logCosmeticSelection
});
