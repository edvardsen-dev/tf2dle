import type { WeaponAttribute } from '#lib/features/games/weapon/contracts.ts';

export interface WeaponTwoFeedback {
	name: string;
	correct: boolean;
	attributes: WeaponAttribute[];
}

export interface CurrentWeaponTwo {
	weapon: { numberOfTotalAttributes: number; attributes: WeaponAttribute[] };
	numberOfCorrectGuesses: number;
}
