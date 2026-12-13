import { query } from '$app/server';
import { loadMapGameService } from '#lib/features/games/load-game/map.dependencies.server.ts';

export const getMapGame = query(() => loadMapGameService.execute());
