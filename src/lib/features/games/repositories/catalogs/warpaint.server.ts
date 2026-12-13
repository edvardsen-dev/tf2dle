import data from '#lib/features/gamemodes/warpaint/server/warpaints.data.json';
import { requireCatalog } from '#lib/features/games/common/runtime.server.ts';
import type { Warpaint } from '#lib/features/games/warpaint/model.server.ts';

export const warpaintCatalog = requireCatalog<Warpaint>(data);
