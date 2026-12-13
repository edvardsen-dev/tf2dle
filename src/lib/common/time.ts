/** A UTC date in YYYY-MM-DD form. */
export type DayKey = string;

export function utcDay(date: Date): DayKey {
	return date.toISOString().slice(0, 10);
}

export function previousUtcDay(date: Date): DayKey {
	const previous = new Date(date);
	previous.setUTCDate(previous.getUTCDate() - 1);
	return utcDay(previous);
}
