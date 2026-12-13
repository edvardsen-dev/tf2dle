export type Crop = { x: number; y: number; width: number; height: number };
export interface WarpaintClues {
	shortlist?: Array<{ name: string; ruledOut: boolean }>;
	collection?: string;
}
export interface WarpaintFeedback extends WarpaintClues {
	name: string;
	thumbnail: string;
	correct: boolean;
	feedback: {
		collection: { value: string; status: 'correct' | 'incorrect' };
		grade: { value: string; status: 'correct' | 'incorrect' };
	};
}
export interface CurrentWarpaint {
	warpaint: { thumbnail: string; crop: Crop };
	numberOfCorrectGuesses: number;
}
export const WARPAINT_HINTS = {
	largerCrop: 1,
	canvas: 2,
	fullImage: 3,
	shortlist: 4,
	collection: 5
} as const;
