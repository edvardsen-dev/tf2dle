import { utcDay } from '#lib/common/time.ts';
import { resolveDaily, type DailyStore } from '#lib/features/games/common/daily.server.ts';
import type { LoadedGame } from '#lib/features/games/contracts.ts';
import type { CurrentWarpaint } from '#lib/features/games/warpaint/contracts.ts';
import type {
	Warpaint,
	WarpaintDaily,
	WarpaintSelection
} from '#lib/features/games/warpaint/model.server.ts';

interface Dependencies {
	repo: DailyStore<WarpaintDaily, WarpaintSelection>;
	catalog: readonly Warpaint[];
	choose: () => WarpaintSelection;
	now: () => Date;
	onSelected: (selection: WarpaintSelection) => void;
}

export class LoadWarpaintGameService {
	constructor(private readonly deps: Dependencies) {}
	async execute(): Promise<LoadedGame<CurrentWarpaint>> {
		const day = utcDay(this.deps.now());
		const daily = await resolveDaily(this.deps.repo, day, this.deps.choose, this.deps.onSelected);
		const answer = this.deps.catalog.find((item) => item.name === daily.name);
		if (!answer) throw new Error('Selected warpaint is missing from the dataset');
		return {
			current: {
				warpaint: {
					thumbnail: answer.image,
					crop: answer.crop ?? { x: 0.32, y: 0.29, width: 0.18, height: 0.18 }
				},
				numberOfCorrectGuesses: daily.hasWon
			},
			options: this.deps.catalog.map(({ name, image }) => ({ name, thumbnail: image })),
			day
		};
	}
}
