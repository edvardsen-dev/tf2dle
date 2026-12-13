import type { Evaluation, GuessInput } from '#lib/features/games/contracts.ts';
import type { MapFeedback } from '#lib/features/games/map/contracts.ts';
import type { GameMap, MapDaily } from '#lib/features/games/map/model.server.ts';

export function compareMap(
	input: GuessInput,
	daily: MapDaily,
	catalog: readonly GameMap[],
	currentYear: number
): Evaluation<MapFeedback> {
	const guessed = catalog.find((item) => item.name.toLowerCase() === input.guess.toLowerCase());
	const answer = catalog.find((item) => item.name === daily.name);
	// Dayjs(undefined).year() used the current year in the legacy unknown-name fallback.
	const year = guessed ? Number(guessed.releaseDate.slice(0, 4)) : currentYear;
	const answerYear = answer ? Number(answer.releaseDate.slice(0, 4)) : currentYear;
	const correct = guessed?.name === answer?.name;
	return {
		ok: true,
		value: {
			correct,
			name: { status: correct ? 'correct' : 'incorrect', value: guessed?.name ?? '' },
			gameModes: {
				status:
					guessed?.gameModes.join(',') === answer?.gameModes.join(',')
						? 'correct'
						: guessed?.gameModes.some((mode) => answer?.gameModes.includes(mode))
							? 'partial'
							: 'incorrect',
				value: guessed?.gameModes ?? []
			},
			releaseDate: {
				status: year === answerYear ? 'correct' : year < answerYear ? 'later' : 'earlier',
				value: year
			},
			thumbnail: guessed?.thumbnail ?? ''
		}
	};
}
