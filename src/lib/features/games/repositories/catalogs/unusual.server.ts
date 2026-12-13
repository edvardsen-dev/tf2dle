import data from '#lib/server/data/unusuals.json';
import { requireCatalog } from '#lib/features/games/common/runtime.server.ts';
import type { Unusual } from '#lib/features/games/unusual/model.server.ts';

export const unusualCatalog = requireCatalog<Unusual>(data);
