import { query } from '$app/server';
import { loadUnusualGameService } from '#lib/features/games/load-game/unusual.dependencies.server.ts';

export const getUnusualGame = query(() => loadUnusualGameService.execute());
