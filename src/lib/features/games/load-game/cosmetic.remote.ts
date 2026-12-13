import { query } from '$app/server';
import { loadCosmeticGameService } from '#lib/features/games/load-game/cosmetic.dependencies.server.ts';

export const getCosmeticGame = query(() => loadCosmeticGameService.execute());
