import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now } from '#lib/features/games/common/runtime.server.ts';
import { warpaintCatalog } from '#lib/features/games/repositories/catalogs/warpaint.server.ts';
import { createWarpaintRepository } from '#lib/features/games/repositories/warpaint.prisma.server.ts';
import { selectWarpaint } from '#lib/features/games/warpaint/select-answer.server.ts';
import { LoadWarpaintGameService } from '#lib/features/games/load-game/warpaint-service.server.ts';

export const loadWarpaintGameService = new LoadWarpaintGameService({
	repo: createWarpaintRepository(db),
	catalog: warpaintCatalog,
	choose: () => selectWarpaint(warpaintCatalog, getRandomItem),
	now,
	onSelected: () => {}
});
