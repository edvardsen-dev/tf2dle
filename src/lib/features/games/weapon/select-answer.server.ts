import type { GetRandomItem } from '#lib/common/random.ts';
import type { Weapon, WeaponSelection } from '#lib/features/games/weapon/model.server.ts';

export function selectWeapon(catalog: readonly Weapon[], pick: GetRandomItem): WeaponSelection {
	return { name: pick(catalog).name };
}
