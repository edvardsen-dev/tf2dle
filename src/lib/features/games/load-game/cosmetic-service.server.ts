import { utcDay } from '#lib/common/time.ts';
import { resolveDaily, type DailyStore } from '#lib/features/games/common/daily.server.ts';
import type { LoadedGame } from '#lib/features/games/contracts.ts';
import type { CurrentCosmetic } from '#lib/features/games/cosmetic/contracts.ts';
import type {
	Cosmetic,
	CosmeticDaily,
	CosmeticSelection
} from '#lib/features/games/cosmetic/model.server.ts';

interface Dependencies {
	repo: DailyStore<CosmeticDaily, CosmeticSelection>;
	catalog: readonly Cosmetic[];
	choose: () => CosmeticSelection;
	now: () => Date;
	onSelected: (selection: CosmeticSelection) => void;
}

export class LoadCosmeticGameService {
	constructor(private readonly deps: Dependencies) {}
	async execute(): Promise<LoadedGame<CurrentCosmetic>> {
		const day = utcDay(this.deps.now());
		const daily = await resolveDaily(this.deps.repo, day, this.deps.choose, this.deps.onSelected);
		const answer = this.deps.catalog.find((item) => item.name === daily.name);
		return {
			current: {
				cosmetic: { thumbnail: answer?.image ?? daily.thumbnail, rotation: daily.rotation },
				numbersOfCorrectGuesses: daily.hasWon
			},
			options: this.deps.catalog.map(({ name, image }) => ({ name, thumbnail: image })),
			day
		};
	}
}
