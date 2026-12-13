import type { Evaluation, GuessInput } from '#lib/features/games/contracts.ts';
import type { WeaponTwoFeedback } from '#lib/features/games/weapon-two/contracts.ts';
import type { Weapon, WeaponTwoDaily } from '#lib/features/games/weapon-two/model.server.ts';
import { maskedAttributes } from '#lib/features/games/weapon-two/select-answer.server.ts';

export function compareWeaponTwo(
	input: GuessInput,
	daily: WeaponTwoDaily,
	catalog: readonly Weapon[]
): Evaluation<WeaponTwoFeedback> {
	const answer = catalog.find((item) => item.name === daily.name && item.attributes.length > 1);
	if (!answer) throw new Error('Selected weapon is missing from the answer pool');
	const attributes = maskedAttributes(answer);
	const correct = input.guess === daily.name;
	return {
		ok: true,
		value: {
			name: input.guess,
			correct,
			attributes:
				!correct && input.numberOfGuesses < attributes.length - 1
					? attributes.slice(1, input.numberOfGuesses + 2)
					: attributes.slice(1)
		}
	};
}
