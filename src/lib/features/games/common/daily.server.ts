import type { DayKey } from '#lib/common/time.ts';

export interface DailyStore<Daily, Selection> {
	findDaily(day: DayKey): Promise<Daily | null>;
	saveDaily(day: DayKey, selection: Selection): Promise<Daily>;
}

export async function resolveDaily<Daily, Selection>(
	repo: DailyStore<Daily, Selection>,
	day: DayKey,
	choose: () => Selection,
	onSelected: (selection: Selection) => void
): Promise<Daily> {
	const existing = await repo.findDaily(day);
	if (existing) return existing;
	const selection = choose();
	const saved = await repo.saveDaily(day, selection);
	onSelected(selection);
	return saved;
}
