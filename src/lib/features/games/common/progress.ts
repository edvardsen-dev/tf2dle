export interface HistoryEntry {
	v: 1;
	day: string;
	answer: string | null;
	guesses: string[];
	won: boolean;
	firstGuessAt: string;
	finishedAt: string | null;
}

// One entry per daily puzzle played, oldest first. Kept for Wrapped; see docs/plans/wrapped-history.md.
export const HISTORY_LIMIT = 400;

export interface Progress<Guess, Extra> {
	guesses: Guess[];
	lastEvent: { event: 'won' | 'guessed'; date: string } | null;
	streak: number;
	stats: Array<number | null>;
	history: HistoryEntry[];
	extra: Extra;
}

export function emptyProgress<G, E>(extra: E): Progress<G, E> {
	return { guesses: [], lastEvent: null, streak: 0, stats: [], history: [], extra };
}
