import type { ComparisonStatus } from '#lib/features/games/contracts.ts';

export function compareArrays(
	guess: readonly string[],
	answer: readonly string[]
): ComparisonStatus {
	return guess.join(',') === answer.join(',')
		? 'correct'
		: guess.some((value) => answer.includes(value))
			? 'partial'
			: 'incorrect';
}
