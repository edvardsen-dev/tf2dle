import data from '#lib/server/data/weapons.json';
import { requireCatalog } from '#lib/features/games/common/runtime.server.ts';
import type { Weapon } from '#lib/features/games/weapon/model.server.ts';

// JSON widens attribute variants to string; the producer emits the three declared variants.
export const weaponCatalog = requireCatalog<Weapon>(data as Weapon[]);
