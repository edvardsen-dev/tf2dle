import data from '#lib/server/data/cosmetics.json';
import { requireCatalog } from '#lib/features/games/common/runtime.server.ts';
import type { Cosmetic } from '#lib/features/games/cosmetic/model.server.ts';

export const cosmeticCatalog = requireCatalog<Cosmetic>(data);
