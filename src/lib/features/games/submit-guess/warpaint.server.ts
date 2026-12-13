import type { DayKey } from '#lib/common/time.ts';
import type { Evaluation, GuessInput } from '#lib/features/games/contracts.ts';
import {
	WARPAINT_HINTS,
	type WarpaintClues,
	type WarpaintFeedback
} from '#lib/features/games/warpaint/contracts.ts';
import type { Warpaint, WarpaintDaily } from '#lib/features/games/warpaint/model.server.ts';

export function warpaintClues(
	paint: Warpaint,
	day: DayKey,
	attempt: number,
	catalog: readonly Warpaint[]
): WarpaintClues {
	if (attempt < WARPAINT_HINTS.shortlist) return {};
	const seed = `${day}:${paint.name}`;
	const rank = (name: string) => {
		let hash = 2166136261;
		for (const char of `${seed}:${name}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
		return hash >>> 0;
	};
	const similarity = (candidate: Warpaint) =>
		Number(candidate.collection === paint.collection) * 2 + Number(candidate.grade === paint.grade);
	const candidates = catalog
		.filter(({ name }) => name !== paint.name)
		.sort((a, b) => similarity(b) - similarity(a) || rank(a.name) - rank(b.name));
	const preferred = [
		...candidates.filter((candidate) => candidate.collection === paint.collection).slice(0, 3),
		...candidates
			.filter(
				(candidate) => candidate.collection !== paint.collection && candidate.grade === paint.grade
			)
			.slice(0, 2)
	];
	const distractors = [...new Set([...preferred, ...candidates])].slice(0, 5);
	return {
		shortlist: [paint, ...distractors]
			.sort((a, b) => rank(a.name) - rank(b.name))
			.map((candidate) => ({
				name: candidate.name,
				ruledOut: attempt >= WARPAINT_HINTS.collection && candidate.collection !== paint.collection
			})),
		...(attempt >= WARPAINT_HINTS.collection ? { collection: paint.collection } : {})
	};
}

export function compareWarpaint(
	input: GuessInput,
	daily: WarpaintDaily,
	day: DayKey,
	catalog: readonly Warpaint[]
): Evaluation<WarpaintFeedback> {
	const guessed = catalog.find((item) => item.name === input.guess);
	if (!guessed) return { ok: false, reason: 'invalid-guess' };
	const answer = catalog.find((item) => item.name === daily.name);
	if (!answer) throw new Error('Selected warpaint is missing from the dataset');
	return {
		ok: true,
		value: {
			name: guessed.name,
			thumbnail: guessed.image,
			correct: guessed.name === answer.name,
			...warpaintClues(answer, day, input.numberOfGuesses, catalog),
			feedback: {
				collection: {
					value: guessed.collection,
					status: guessed.collection === answer.collection ? 'correct' : 'incorrect'
				},
				grade: {
					value: guessed.grade,
					status: guessed.grade === answer.grade ? 'correct' : 'incorrect'
				}
			}
		}
	};
}
