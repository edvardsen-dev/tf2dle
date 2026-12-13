import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now } from '#lib/features/games/common/runtime.server.ts';
import { mapCatalog } from '#lib/features/games/repositories/catalogs/map.server.ts';
import { createMapRepository } from '#lib/features/games/repositories/map.prisma.server.ts';
import { selectMap } from '#lib/features/games/map/select-answer.server.ts';
import { logMapSelection } from '#lib/features/games/map/selection-log.server.ts';
import { LoadMapGameService } from '#lib/features/games/load-game/map-service.server.ts';

export const loadMapGameService = new LoadMapGameService({
	repo: createMapRepository(db),
	catalog: mapCatalog,
	choose: () => selectMap(mapCatalog, getRandomItem, Math.random),
	now,
	onSelected: logMapSelection
});
