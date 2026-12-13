import type { Crop } from '#lib/features/games/warpaint/contracts.ts';

export interface Warpaint {
	name: string;
	image: string;
	collection: string;
	grade: string;
	wear: string;
	releaseDate: string;
	link: string;
	crop?: Crop;
}
export interface WarpaintSelection {
	name: string;
}
export interface WarpaintDaily extends WarpaintSelection {
	hasWon: number;
}
