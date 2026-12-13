import type { ComparisonStatus, YearStatus } from '#lib/features/games/contracts.ts';

export interface MapFeedback {
	correct: boolean;
	name: { status: 'correct' | 'incorrect'; value: string };
	gameModes: { status: ComparisonStatus; value: string[] };
	releaseDate: { status: YearStatus; value: number };
	thumbnail: string;
}

export interface CurrentMap {
	image: { url: string; startingPos: { x: number; y: number } };
	correctGuesses: number;
}
