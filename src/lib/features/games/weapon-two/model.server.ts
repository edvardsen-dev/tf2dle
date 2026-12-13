export type { Weapon } from '#lib/features/games/weapon/model.server.ts';
export interface WeaponTwoSelection {
	name: string;
}
export interface WeaponTwoDaily extends WeaponTwoSelection {
	hasWon: number;
}
