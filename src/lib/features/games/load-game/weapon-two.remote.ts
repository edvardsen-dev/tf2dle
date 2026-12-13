import { query } from '$app/server';
import { loadWeaponTwoGameService } from '#lib/features/games/load-game/weapon-two.dependencies.server.ts';

export const getWeaponTwoGame = query(() => loadWeaponTwoGameService.execute());
