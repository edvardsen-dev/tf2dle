import { previousUtcDay } from '#lib/common/time.ts';
import { resolveDaily, type DailyStore } from '#lib/features/games/common/daily.server.ts';

export interface GetYesterdayAnswer {
	execute(): Promise<string>;
}

interface Dependencies<Daily, Selection> {
	repo: DailyStore<Daily, Selection>;
	choose: () => Selection;
	now: () => Date;
	onSelected: (selection: Selection) => void;
}

export class GetYesterdayService<
	Daily extends { name: string },
	Selection
> implements GetYesterdayAnswer {
	constructor(private readonly deps: Dependencies<Daily, Selection>) {}

	async execute(): Promise<string> {
		const daily = await resolveDaily(
			this.deps.repo,
			previousUtcDay(this.deps.now()),
			this.deps.choose,
			this.deps.onSelected
		);
		return daily.name;
	}
}
