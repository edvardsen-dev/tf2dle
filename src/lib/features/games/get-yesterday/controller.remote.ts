import { query } from '$app/server';
import { gameModeSchema } from '#lib/features/games/get-yesterday/input-schema.server.ts';
import { yesterdayServices } from '#lib/features/games/get-yesterday/registry.server.ts';

export const getYesterdayAnswer = query(gameModeSchema, (mode) =>
	yesterdayServices[mode].execute()
);
