import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now } from '#lib/features/games/common/runtime.server.ts';
import { warpaintCatalog } from '#lib/features/games/repositories/catalogs/warpaint.server.ts';
import { createWarpaintRepository } from '#lib/features/games/repositories/warpaint.prisma.server.ts';
import { selectWarpaint } from '#lib/features/games/warpaint/select-answer.server.ts';
import { GetYesterdayService } from '#lib/features/games/get-yesterday/service.server.ts';

export const getYesterdayWarpaintService = new GetYesterdayService({
	repo: createWarpaintRepository(db),
	choose: () => selectWarpaint(warpaintCatalog, getRandomItem),
	now,
	onSelected: () => {}
});
