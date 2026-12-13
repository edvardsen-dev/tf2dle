import { utcDay } from '#lib/common/time.ts';
import { resolveDaily, type DailyStore } from '#lib/features/games/common/daily.server.ts';
import type { LoadedGame } from '#lib/features/games/contracts.ts';
import type { CurrentMap } from '#lib/features/games/map/contracts.ts';
import type { GameMap, MapDaily, MapSelection } from '#lib/features/games/map/model.server.ts';

interface Dependencies {
	repo: DailyStore<MapDaily, MapSelection>;
	catalog: readonly GameMap[];
	choose: () => MapSelection;
	now: () => Date;
	onSelected: (selection: MapSelection) => void;
}

export class LoadMapGameService {
	constructor(private readonly deps: Dependencies) {}
	async execute(): Promise<LoadedGame<CurrentMap>> {
		const day = utcDay(this.deps.now());
		const daily = await resolveDaily(this.deps.repo, day, this.deps.choose, this.deps.onSelected);
		return {
			current: {
				image: {
					url: this.deps.catalog.find((item) => item.name === daily.name)?.image ?? '',
					startingPos: { x: daily.startingPosX, y: daily.startingPosY }
				},
				correctGuesses: daily.hasWon
			},
			options: this.deps.catalog.map(({ name, thumbnail }) => ({ name, thumbnail })),
			day
		};
	}
}
