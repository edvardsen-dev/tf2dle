export interface UnusualFeedback {
	correct: boolean;
	name: string;
	thumbnail: string;
	series?: string;
}

export interface CurrentUnusual {
	unusual: { thumbnail: string; rotation: number };
	numberOfCorrectGuesses: number;
}
