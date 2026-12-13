import type { DayKey } from '#lib/common/time.ts';

export const GAME_MODE_IDS = [
	'weapon',
	'weapon-2',
	'map',
	'cosmetic',
	'unusual',
	'warpaint'
] as const;
export type GameModeId = (typeof GAME_MODE_IDS)[number];

export interface GuessInput {
	guess: string;
	numberOfGuesses: number;
	expectedDay?: DayKey;
}

export interface GuessResult {
	correct: boolean;
	guessedAt: string;
}

export type Evaluation<T> =
	{ ok: true; value: T } | { ok: false; reason: 'invalid-guess' | 'stale-day' };

export interface PickerOption {
	name: string;
	thumbnail: string;
}

export interface LoadedGame<Current> {
	current: Current;
	options: PickerOption[];
	day: DayKey;
}

export type ComparisonStatus = 'correct' | 'incorrect' | 'partial';
export type YearStatus = 'correct' | 'earlier' | 'later';
