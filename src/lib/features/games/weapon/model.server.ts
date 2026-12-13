import type { WeaponAttribute } from '#lib/features/games/weapon/contracts.ts';

export interface Weapon {
	name: string;
	image: string;
	link: string;
	killIcon: string | null;
	releaseDate: string;
	usedBy: string[];
	slot: string[];
	ammoLoaded: string | null;
	ammoCarried: string | null;
	reloadType: string | null;
	qualities: string[];
	attributes: WeaponAttribute[];
}

export interface WeaponSelection {
	name: string;
}
export interface WeaponDaily extends WeaponSelection {
	hasWon: number;
}
