import { command } from '$app/server';
import { error } from '@sveltejs/kit';
import { guessInputSchema } from '#lib/features/games/submit-guess/input-schema.server.ts';
import { submitCosmeticGuessService } from '#lib/features/games/submit-guess/cosmetic.dependencies.server.ts';

export const submitCosmeticGuess = command(guessInputSchema, async (input) => {
	const result = await submitCosmeticGuessService.execute(input);
	if (!result.ok) {
		if (result.reason === 'stale-day')
			error(409, 'The daily game has changed. Reload before guessing.');
		error(400, 'Please select a cosmetic from the list.');
	}
	return result.value;
});
