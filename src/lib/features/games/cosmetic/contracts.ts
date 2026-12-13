export interface CosmeticFeedback {
	correct: boolean;
	name: string;
	thumbnail: string;
	usedBy?: string;
}

export interface CurrentCosmetic {
	cosmetic: { thumbnail: string; rotation: number };
	numbersOfCorrectGuesses: number;
}
