import type { GuessResult } from '#lib/features/games/contracts.ts';
import type { Progress } from '#lib/features/games/common/progress.ts';

export class RecordGuessService<R extends GuessResult, G, E> {
	constructor(private readonly mapping: {
		toStoredGuess: (result: R, name: string) => G;
		updateExtra: (extra: E, result: R) => E;
	}) {}
	execute(current: Progress<G, E>, result: R, name: string): Progress<G, E> {
		if (current.lastEvent?.event === 'won') return current;
		const guesses = [this.mapping.toStoredGuess(result, name), ...current.guesses];
		const stats = [...current.stats];
		if (result.correct) stats[guesses.length - 1] = (stats[guesses.length - 1] ?? 0) + 1;
		return {
			guesses, stats,
			lastEvent: { event: result.correct ? 'won' : 'guessed', date: result.guessedAt },
			streak: current.streak + Number(result.correct),
			extra: this.mapping.updateExtra(current.extra, result)
		};
	}
}
