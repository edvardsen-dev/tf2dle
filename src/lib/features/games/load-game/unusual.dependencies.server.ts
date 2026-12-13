import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now } from '#lib/features/games/common/runtime.server.ts';
import { unusualCatalog } from '#lib/features/games/repositories/catalogs/unusual.server.ts';
import { createUnusualRepository } from '#lib/features/games/repositories/unusual.prisma.server.ts';
import { selectUnusual } from '#lib/features/games/unusual/select-answer.server.ts';
import { logUnusualSelection } from '#lib/features/games/unusual/selection-log.server.ts';
import { LoadUnusualGameService } from '#lib/features/games/load-game/unusual-service.server.ts';

export const loadUnusualGameService = new LoadUnusualGameService({
	repo: createUnusualRepository(db),
	catalog: unusualCatalog,
	choose: () => selectUnusual(unusualCatalog, getRandomItem),
	now,
	onSelected: logUnusualSelection
});
