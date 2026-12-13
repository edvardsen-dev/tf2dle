import { query } from '$app/server';
import { loadWarpaintGameService } from '#lib/features/games/load-game/warpaint.dependencies.server.ts';

export const getWarpaintGame = query(() => loadWarpaintGameService.execute());
