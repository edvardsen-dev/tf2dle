import type { Evaluation, GuessInput } from '#lib/features/games/contracts.ts';
import type { UnusualFeedback } from '#lib/features/games/unusual/contracts.ts';
import type { Unusual, UnusualDaily } from '#lib/features/games/unusual/model.server.ts';

export function compareUnusual(
	input: GuessInput,
	daily: UnusualDaily,
	catalog: readonly Unusual[]
): Evaluation<UnusualFeedback> {
	const guessed = catalog.find((item) => item.name === input.guess);
	const answer = catalog.find((item) => item.name === daily.name);
	return {
		ok: true,
		value: {
			correct: input.guess === daily.name,
			name: guessed?.name ?? '',
			thumbnail: guessed?.image ?? '',
			series: input.numberOfGuesses >= 9 ? (answer?.series ?? daily.series) : undefined
		}
	};
}
