import { command } from '$app/server';
import { error } from '@sveltejs/kit';
import { guessInputSchema } from '#lib/features/games/submit-guess/input-schema.server.ts';
import { submitWeaponGuessService } from '#lib/features/games/submit-guess/weapon.dependencies.server.ts';

export const submitWeaponGuess = command(guessInputSchema, async (input) => {
	const result = await submitWeaponGuessService.execute(input);
	if (!result.ok) {
		if (result.reason === 'stale-day')
			error(409, 'The daily game has changed. Reload before guessing.');
		error(400, 'Please select a weapon from the list.');
	}
	return result.value;
});
