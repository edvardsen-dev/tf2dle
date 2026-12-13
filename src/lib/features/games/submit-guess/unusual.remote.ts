import { command } from '$app/server';
import { error } from '@sveltejs/kit';
import { guessInputSchema } from '#lib/features/games/submit-guess/input-schema.server.ts';
import { submitUnusualGuessService } from '#lib/features/games/submit-guess/unusual.dependencies.server.ts';

export const submitUnusualGuess = command(guessInputSchema, async (input) => {
	const result = await submitUnusualGuessService.execute(input);
	if (!result.ok) {
		if (result.reason === 'stale-day')
			error(409, 'The daily game has changed. Reload before guessing.');
		error(400, 'Please select an unusual effect from the list.');
	}
	return result.value;
});
