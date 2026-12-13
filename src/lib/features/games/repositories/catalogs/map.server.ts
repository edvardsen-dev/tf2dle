import data from '#lib/server/data/maps.json';
import { requireCatalog } from '#lib/features/games/common/runtime.server.ts';
import type { GameMap } from '#lib/features/games/map/model.server.ts';

export const mapCatalog = requireCatalog<GameMap>(data);
