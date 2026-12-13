export interface Unusual {
	name: string;
	image: string;
	series: string;
	type: string;
}

export interface UnusualSelection {
	name: string;
	thumbnail: string;
	rotation: number;
	series: string;
}

export interface UnusualDaily extends UnusualSelection {
	hasWon: number;
}
