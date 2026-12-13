import { command } from '$app/server';
import { error } from '@sveltejs/kit';
import { guessInputSchema } from '#lib/features/games/submit-guess/input-schema.server.ts';
import { submitWarpaintGuessService } from '#lib/features/games/submit-guess/warpaint.dependencies.server.ts';

export const submitWarpaintGuess = command(guessInputSchema, async (input) => {
	const result = await submitWarpaintGuessService.execute(input);
	if (!result.ok) {
		if (result.reason === 'stale-day')
			error(409, 'The daily game has changed. Reload before guessing.');
		error(400, 'Please select a warpaint from the list.');
	}
	return result.value;
});
