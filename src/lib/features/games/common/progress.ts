export interface Progress<Guess, Extra> {
	guesses: Guess[];
	lastEvent: { event: 'won' | 'guessed'; date: string } | null;
	streak: number;
	stats: Array<number | null>;
	extra: Extra;
}

export function emptyProgress<G, E>(extra: E): Progress<G, E> {
	return { guesses: [], lastEvent: null, streak: 0, stats: [], extra };
}
