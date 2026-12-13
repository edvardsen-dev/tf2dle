import type { ComparisonStatus, YearStatus } from '#lib/features/games/contracts.ts';

export interface WeaponAttribute {
	text: string;
	variant: 'positive' | 'negative' | 'neutral';
}

export interface WeaponFeedback {
	correct: boolean;
	name: string;
	numberOfCorrectGuesses: number;
	releaseDate: { status: YearStatus; value: number };
	usedBy: { status: ComparisonStatus; value: string[] };
	slot: { status: ComparisonStatus; value: string[] };
	magazineSize: { status: 'correct' | 'incorrect'; value: string };
	qualities: { status: ComparisonStatus; value: string[] };
}
