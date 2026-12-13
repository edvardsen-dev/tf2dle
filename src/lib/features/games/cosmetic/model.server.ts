export interface Cosmetic {
	name: string;
	image: string;
	usedBy: string;
}

export interface CosmeticSelection {
	name: string;
	thumbnail: string;
	rotation: number;
	usedBy: string;
}

export interface CosmeticDaily extends CosmeticSelection {
	hasWon: number;
}
