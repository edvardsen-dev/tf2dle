import * as v from 'valibot';

export const guessInputSchema = v.strictObject({
	guess: v.string(),
	numberOfGuesses: v.pipe(
		v.number(),
		v.integer(),
		v.minValue(1),
		v.maxValue(Number.MAX_SAFE_INTEGER)
	),
	expectedDay: v.optional(v.pipe(v.string(), v.isoDate()))
});
