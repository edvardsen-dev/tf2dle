import type { GetRandomItem } from '#lib/common/random.ts';
import type { Weapon, WeaponTwoSelection } from '#lib/features/games/weapon-two/model.server.ts';

export function selectWeaponTwo(
	catalog: readonly Weapon[],
	pick: GetRandomItem
): WeaponTwoSelection {
	return { name: pick(catalog.filter((item) => item.attributes.length > 1)).name };
}

export function maskedAttributes(answer: Weapon) {
	return answer.attributes.map((attribute) => ({
		...attribute,
		text: attribute.text.replace(answer.name, '___')
	}));
}
