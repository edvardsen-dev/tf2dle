import type { Evaluation, GuessInput } from '#lib/features/games/contracts.ts';

interface Dependencies<Feedback> {
	isKnownGuess: (guess: string) => boolean;
	submit: { execute(input: GuessInput): Promise<Evaluation<Feedback>> };
}

/** Warpaint rejects unknown names before lazily initializing a daily record. */
export class SubmitWarpaintGuessService<Feedback> {
	constructor(private readonly deps: Dependencies<Feedback>) {}

	async execute(input: GuessInput): Promise<Evaluation<Feedback>> {
		if (!this.deps.isKnownGuess(input.guess)) return { ok: false, reason: 'invalid-guess' };
		return this.deps.submit.execute(input);
	}
}
