import dayjs from '#lib/configs/dayjsConfig.ts';
import {
	buildDashboardMetrics,
	getMonthBounds,
	resolveMonthSelection,
	type GameMetricRow,
	type PageMetricRow
} from '#lib/server/metricsUtils.ts';

interface Dependencies {
	repo: {
		findGameRows(start: Date, end: Date): Promise<GameMetricRow[]>;
		findPageRows(start: Date, end: Date): Promise<PageMetricRow[]>;
	};
	now: () => Date;
}

export class GetDashboardService {
	constructor(private readonly deps: Dependencies) {}
	async execute(monthParam: string | null) {
		const now = dayjs.utc(this.deps.now());
		const selection = resolveMonthSelection(monthParam, now);
		const { start, end } = getMonthBounds(selection);
		const [games, pages] = await Promise.all([
			this.deps.repo.findGameRows(start, end),
			this.deps.repo.findPageRows(start, end)
		]);
		return buildDashboardMetrics(selection, games, pages, now);
	}
}
