import type { Evaluation, GuessInput } from '#lib/features/games/contracts.ts';
import { compareArrays } from '#lib/features/games/common/comparison.server.ts';
import type { WeaponFeedback } from '#lib/features/games/weapon/contracts.ts';
import type { Weapon, WeaponDaily } from '#lib/features/games/weapon/model.server.ts';

const classes = [
	'Scout',
	'Soldier',
	'Pyro',
	'Demoman',
	'Heavy',
	'Engineer',
	'Medic',
	'Sniper',
	'Spy'
];
const aliases: Readonly<Record<string, string[]>> = {
	'All classes': classes,
	'All classes (except Engineer and Spy)': classes.filter(
		(name) => name !== 'Engineer' && name !== 'Spy'
	),
	'All classes (except Spy)': classes.filter((name) => name !== 'Spy')
};

export function weaponReleaseYear(date: string): number {
	return Number(date.match(/\b\d{4}\b/)?.[0] ?? 2007);
}

export function compareWeapon(
	input: GuessInput,
	daily: WeaponDaily,
	catalog: readonly Weapon[]
): Evaluation<WeaponFeedback> {
	const guessed = catalog.find((item) => item.name === input.guess);
	const answer = catalog.find((item) => item.name === daily.name);
	if (!guessed || !answer) return { ok: false, reason: 'invalid-guess' };
	const year = weaponReleaseYear(guessed.releaseDate);
	const answerYear = weaponReleaseYear(answer.releaseDate);
	const usedBy = aliases[guessed.usedBy[0]] ?? guessed.usedBy;
	const answerClasses = aliases[answer.usedBy[0]] ?? answer.usedBy;
	const correct = guessed.name === answer.name;
	return {
		ok: true,
		value: {
			correct,
			name: input.guess,
			// Legacy feedback includes the count after accepting this guess.
			numberOfCorrectGuesses: daily.hasWon + Number(correct),
			releaseDate: {
				status: year === answerYear ? 'correct' : year < answerYear ? 'later' : 'earlier',
				value: year
			},
			usedBy: { status: compareArrays(usedBy, answerClasses), value: usedBy },
			slot: { status: compareArrays(guessed.slot, answer.slot), value: guessed.slot },
			magazineSize: {
				status: guessed.ammoLoaded === answer.ammoLoaded ? 'correct' : 'incorrect',
				value: guessed.ammoLoaded ?? 'No ammo'
			},
			qualities: {
				status: compareArrays(guessed.qualities, answer.qualities),
				value: guessed.qualities
			}
		}
	};
}
