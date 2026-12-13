import type { Evaluation, GuessInput } from '#lib/features/games/contracts.ts';
import type { CosmeticFeedback } from '#lib/features/games/cosmetic/contracts.ts';
import type { Cosmetic, CosmeticDaily } from '#lib/features/games/cosmetic/model.server.ts';

export function compareCosmetic(
	input: GuessInput,
	daily: CosmeticDaily,
	catalog: readonly Cosmetic[]
): Evaluation<CosmeticFeedback> {
	const guessed = catalog.find((item) => item.name === input.guess);
	const answer = catalog.find((item) => item.name === daily.name);
	return {
		ok: true,
		value: {
			correct: input.guess === daily.name,
			name: guessed?.name ?? '',
			thumbnail: guessed?.image ?? '',
			usedBy: input.numberOfGuesses >= 9 ? (answer?.usedBy ?? daily.usedBy) : undefined
		}
	};
}
