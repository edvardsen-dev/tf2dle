// @vitest-environment node
import { expect, it } from 'vitest';
import * as v from 'valibot';
import { GAME_MODE_IDS } from '#lib/features/games/contracts.ts';
import { guessInputSchema } from '#lib/features/games/submit-guess/input-schema.server.ts';
import { gameModeSchema } from '#lib/features/games/get-yesterday/input-schema.server.ts';

it.each(GAME_MODE_IDS)('accepts the public yesterday mode %s', (mode) => {
	expect(v.parse(gameModeSchema, mode)).toBe(mode);
});

it.each(['weapon_2', 'Weapon', '', 'toString', '__proto__', '../../server/prisma'])(
	'rejects unsupported yesterday mode %s',
	(mode) => {
		expect(v.safeParse(gameModeSchema, mode).success).toBe(false);
	}
);

it('validates the submit envelope without trimming or normalizing exact-name guesses', () => {
	const input = { guess: ' The Scattergun ', numberOfGuesses: 1, expectedDay: '2026-10-18' };
	expect(v.parse(guessInputSchema, input)).toEqual(input);
	expect(
		v.parse(guessInputSchema, { guess: 'Answer', numberOfGuesses: Number.MAX_SAFE_INTEGER })
	).toEqual({ guess: 'Answer', numberOfGuesses: Number.MAX_SAFE_INTEGER });
});

it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1', null])(
	'rejects an invalid attempt %s',
	(attempt) => {
		expect(
			v.safeParse(guessInputSchema, { guess: 'Answer', numberOfGuesses: attempt }).success
		).toBe(false);
	}
);

it.each([
	{ guess: 'Answer' },
	{ guess: null, numberOfGuesses: 1 },
	{ guess: 'Answer', numberOfGuesses: 1, expectedDay: '2026-10-18T00:00:00Z' },
	{ guess: 'Answer', numberOfGuesses: 1, expectedDay: 'yesterday' },
	{ guess: 'Answer', numberOfGuesses: 1, mode: 'map' }
])('rejects malformed submission input %j', (input) => {
	expect(v.safeParse(guessInputSchema, input).success).toBe(false);
});
