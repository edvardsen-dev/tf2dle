import { logSelection } from '#lib/features/games/common/selection-log.server.ts';
import type { WeaponTwoSelection } from '#lib/features/games/weapon-two/model.server.ts';

export const logWeaponTwoSelection = (selection: WeaponTwoSelection) =>
	logSelection('WeaponTwo', `Selected weapon: ${selection.name}`);
