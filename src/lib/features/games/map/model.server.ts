export interface GameMap {
	name: string;
	thumbnail: string;
	image: string;
	gameModes: string[];
	releaseDate: string;
}

export interface MapSelection {
	name: string;
	startingPosX: number;
	startingPosY: number;
}

export interface MapDaily extends MapSelection {
	hasWon: number;
}
