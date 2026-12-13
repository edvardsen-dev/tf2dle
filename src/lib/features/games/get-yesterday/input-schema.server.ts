import * as v from 'valibot';
import { GAME_MODE_IDS } from '#lib/features/games/contracts.ts';

export const gameModeSchema = v.picklist(GAME_MODE_IDS);
