import { query } from '$app/server';
import { loadWeaponGameService } from '#lib/features/games/load-game/weapon.dependencies.server.ts';

export const getWeaponGame = query(() => loadWeaponGameService.execute());
