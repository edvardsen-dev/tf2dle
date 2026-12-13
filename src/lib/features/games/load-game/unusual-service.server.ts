import { utcDay } from '#lib/common/time.ts';
import { resolveDaily, type DailyStore } from '#lib/features/games/common/daily.server.ts';
import type { LoadedGame } from '#lib/features/games/contracts.ts';
import type { CurrentUnusual } from '#lib/features/games/unusual/contracts.ts';
import type {
	Unusual,
	UnusualDaily,
	UnusualSelection
} from '#lib/features/games/unusual/model.server.ts';

interface Dependencies {
	repo: DailyStore<UnusualDaily, UnusualSelection>;
	catalog: readonly Unusual[];
	choose: () => UnusualSelection;
	now: () => Date;
	onSelected: (selection: UnusualSelection) => void;
}

export class LoadUnusualGameService {
	constructor(private readonly deps: Dependencies) {}
	async execute(): Promise<LoadedGame<CurrentUnusual>> {
		const day = utcDay(this.deps.now());
		const daily = await resolveDaily(this.deps.repo, day, this.deps.choose, this.deps.onSelected);
		const answer = this.deps.catalog.find((item) => item.name === daily.name);
		return {
			current: {
				unusual: { thumbnail: answer?.image ?? daily.thumbnail, rotation: daily.rotation },
				numberOfCorrectGuesses: daily.hasWon
			},
			options: this.deps.catalog.map(({ name, image }) => ({ name, thumbnail: image })),
			day
		};
	}
}
