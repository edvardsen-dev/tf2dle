import { logSelection } from '#lib/features/games/common/selection-log.server.ts';
import type { WeaponSelection } from '#lib/features/games/weapon/model.server.ts';

export const logWeaponSelection = (selection: WeaponSelection) =>
	logSelection('weapon', `Selected weapon: ${selection.name}`);
