import type { GuessResult } from '#lib/features/games/contracts.ts';
import { HISTORY_LIMIT, type HistoryEntry, type Progress } from '#lib/features/games/common/progress.ts';

export class RecordGuessService<R extends GuessResult, G, E> {
	constructor(private readonly mapping: {
		toStoredGuess: (result: R, name: string) => G;
		updateExtra: (extra: E, result: R) => E;
	}) {}
	execute(current: Progress<G, E>, result: R, name: string, day: string): Progress<G, E> {
		if (current.lastEvent?.event === 'won') return current;
		const guesses = [this.mapping.toStoredGuess(result, name), ...current.guesses];
		const stats = [...current.stats];
		if (result.correct) stats[guesses.length - 1] = (stats[guesses.length - 1] ?? 0) + 1;
		return {
			guesses, stats,
			lastEvent: { event: result.correct ? 'won' : 'guessed', date: result.guessedAt },
			streak: current.streak + Number(result.correct),
			history: recordHistory(current.history, day, result, name),
			extra: this.mapping.updateExtra(current.extra, result)
		};
	}
}

function recordHistory(history: HistoryEntry[], day: string, result: GuessResult, name: string): HistoryEntry[] {
	const last = history.at(-1);
	const today = last?.day === day ? last : undefined;
	if (today?.won) return history;
	const entry: HistoryEntry = {
		v: 1, day,
		answer: result.correct ? name : null,
		guesses: [...(today?.guesses ?? []), name],
		won: result.correct,
		firstGuessAt: today?.firstGuessAt ?? result.guessedAt,
		finishedAt: result.correct ? result.guessedAt : null
	};
	return [...(today ? history.slice(0, -1) : history), entry].slice(-HISTORY_LIMIT);
}
