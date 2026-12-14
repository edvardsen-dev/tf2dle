// Wrapped from 2027 on: built from each mode's dated history log (`<prefix>_history`),
// so every number covers one calendar year. See docs/plans/wrapped-history.md.
import type { HistoryEntry } from '#lib/features/games/common/progress.ts';
import { readHistory } from '#lib/features/games/repositories/progress.local-storage.ts';

export interface YearlyMode {
	mode: string;
	name: string;
	prefix: string;
}

export interface YearlyModeSummary {
	mode: string;
	name: string;
	daysPlayed: number;
	wins: number;
	losses: number;
	guesses: number;
	averageGuesses: number | null;
	firstTryWins: number;
	longestStreak: number;
}

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export interface YearlyClass {
	name: string;
	tagline: string;
}

export interface YearlySummary {
	year: number;
	modes: YearlyModeSummary[];
	modesPlayed: number;
	daysPlayed: number;
	totalWins: number;
	losses: number;
	/** Share of played puzzles that were won, 0 to 1. */
	winRate: number | null;
	/** Every guess, including days that were never won. */
	totalGuesses: number;
	averageGuesses: number | null;
	/** wins[i] is the number of wins that took i + 1 guesses. */
	distribution: number[];
	favourite: YearlyModeSummary | null;
	firstTries: Array<{ mode: string; answer: string; day: string }>;
	/** Most days in a row with at least one win, in any mode. */
	longestStreak: number;
	bestModeStreak: { mode: string; days: number } | null;
	busiestMonth: { month: number; days: number } | null;
	busiestWeekday: { weekday: number; days: number } | null;
	timeOfDay: TimeOfDay | null;
	nemesis: { mode: string; answer: string; guesses: number; day: string } | null;
	comfortPick: { name: string; count: number } | null;
	/** Days where every mode was won. */
	perfectDays: number;
	/** Modes played and won per day, keyed by `YYYY-MM-DD`. */
	calendar: Record<string, { played: number; won: number }>;
	playerClass: YearlyClass;
}

export interface YearlySnapshot {
	v: 1;
	takenAt: string;
	summary: YearlySummary;
}

type ReadStorage = Pick<Storage, 'getItem'>;
type SnapshotStorage = Pick<Storage, 'getItem' | 'setItem'>;

const DAY_MS = 86_400_000;
const SNAPSHOT_PREFIX = 'wrapped_snapshot_';

export const snapshotKey = (year: number) => `${SNAPSHOT_PREFIX}${year}`;

function longestRun(days: Iterable<string>): number {
	const sorted = [...new Set(days)].sort();
	let best = 0;
	let run = 0;
	let previous = NaN;
	for (const day of sorted) {
		const time = Date.parse(`${day}T00:00:00Z`);
		run = time - previous === DAY_MS ? run + 1 : 1;
		best = Math.max(best, run);
		previous = time;
	}
	return best;
}

function topBy<K>(counts: Map<K, number>): { key: K; count: number } | null {
	let best: { key: K; count: number } | null = null;
	for (const [key, count] of counts) if (!best || count > best.count) best = { key, count };
	return best;
}

function increment<K>(counts: Map<K, number>, key: K) {
	counts.set(key, (counts.get(key) ?? 0) + 1);
}

/** Uses the browser's own time zone: it describes when the player plays, not the puzzle day. */
function timeOfDay(iso: string): TimeOfDay {
	const hour = new Date(iso).getHours();
	if (hour >= 5 && hour < 12) return 'morning';
	if (hour >= 12 && hour < 18) return 'afternoon';
	if (hour >= 18 && hour < 23) return 'evening';
	return 'night';
}

function summariseMode(mode: YearlyMode, entries: HistoryEntry[]): YearlyModeSummary {
	const won = entries.filter((entry) => entry.won);
	const wonGuesses = won.reduce((total, entry) => total + entry.guesses.length, 0);
	return {
		mode: mode.mode,
		name: mode.name,
		daysPlayed: entries.length,
		wins: won.length,
		losses: entries.length - won.length,
		guesses: entries.reduce((total, entry) => total + entry.guesses.length, 0),
		averageGuesses: won.length > 0 ? wonGuesses / won.length : null,
		firstTryWins: won.filter((entry) => entry.guesses.length === 1).length,
		longestStreak: longestRun(won.map((entry) => entry.day))
	};
}

export function pickYearlyClass(
	summary: Omit<YearlySummary, 'playerClass'>,
	modeCount: number
): YearlyClass {
	const { daysPlayed, totalWins, averageGuesses, longestStreak, modesPlayed, perfectDays } =
		summary;
	if (daysPlayed === 0) return { name: 'Civilian', tagline: 'Yet to join the fight.' };
	if (totalWins < 5)
		return {
			name: 'Recruit',
			tagline: 'Fresh out of the respawn room, with plenty of fights ahead.'
		};
	const firstTries = summary.firstTries.length;
	if (totalWins >= 10 && firstTries / totalWins >= 0.2)
		return { name: 'Sniper', tagline: 'Picks the answer off on the first shot.' };
	if (longestStreak >= 14)
		return { name: 'Engineer', tagline: 'Built a streak and kept it running.' };
	if (modeCount > 1 && perfectDays >= 30)
		return { name: 'Medic', tagline: 'Kept every mode alive, day after day.' };
	if (modesPlayed >= 5) return { name: 'Spy', tagline: 'Comfortable in every disguise.' };
	if (averageGuesses !== null && averageGuesses <= 3)
		return { name: 'Scout', tagline: 'Fast, sharp and never stays still.' };
	if (averageGuesses !== null && averageGuesses >= 6)
		return { name: 'Heavy', tagline: 'Slow and steady, but it always goes down.' };
	if (daysPlayed >= 200) return { name: 'Soldier', tagline: 'Shows up for duty, day after day.' };
	return { name: 'Demoman', tagline: 'A bit of chaos, plenty of wins.' };
}

export function buildYearlyWrapped(
	storage: ReadStorage,
	modes: YearlyMode[],
	year: number
): YearlySummary {
	const inYear = (entry: HistoryEntry) => entry.day.startsWith(`${year}-`);
	const histories = modes.map((mode) => ({
		mode,
		entries: readHistory(storage, mode.prefix).filter(inYear)
	}));
	const summaries = histories.map(({ mode, entries }) => summariseMode(mode, entries));
	const all = histories.flatMap(({ mode, entries }) => entries.map((entry) => ({ mode, entry })));
	const won = all.filter(({ entry }) => entry.won);

	const calendar: YearlySummary['calendar'] = {};
	for (const { entry } of all) {
		const day = (calendar[entry.day] ??= { played: 0, won: 0 });
		day.played += 1;
		if (entry.won) day.won += 1;
	}
	const days = Object.keys(calendar);

	const distribution: number[] = [];
	for (const { entry } of won) {
		const index = entry.guesses.length - 1;
		distribution[index] = (distribution[index] ?? 0) + 1;
	}

	const months = new Map<number, number>();
	const weekdays = new Map<number, number>();
	for (const day of days) {
		const date = new Date(`${day}T00:00:00Z`);
		increment(months, date.getUTCMonth());
		increment(weekdays, date.getUTCDay());
	}

	// One vote per day: the earliest first guess, so a day of six modes isn't counted six times.
	const firstGuessByDay = new Map<string, string>();
	for (const { entry } of all) {
		const current = firstGuessByDay.get(entry.day);
		if (!current || entry.firstGuessAt < current) firstGuessByDay.set(entry.day, entry.firstGuessAt);
	}
	const times = new Map<TimeOfDay, number>();
	for (const iso of firstGuessByDay.values())
		if (!Number.isNaN(Date.parse(iso))) increment(times, timeOfDay(iso));

	const names = new Map<string, number>();
	for (const { entry } of all) for (const name of entry.guesses) increment(names, name);
	const comfort = topBy(names);

	let nemesis: YearlySummary['nemesis'] = null;
	for (const { mode, entry } of won)
		if (entry.answer && entry.guesses.length > (nemesis?.guesses ?? 1))
			nemesis = { mode: mode.name, answer: entry.answer, guesses: entry.guesses.length, day: entry.day };

	const played = summaries.filter((mode) => mode.daysPlayed > 0);
	let favourite: YearlyModeSummary | null = null;
	for (const mode of played) if (!favourite || mode.daysPlayed > favourite.daysPlayed) favourite = mode;
	let bestModeStreak: YearlySummary['bestModeStreak'] = null;
	for (const mode of summaries)
		if (mode.longestStreak > (bestModeStreak?.days ?? 0))
			bestModeStreak = { mode: mode.name, days: mode.longestStreak };

	const totalWins = won.length;
	const totalGuesses = all.reduce((total, { entry }) => total + entry.guesses.length, 0);
	const wonGuesses = won.reduce((total, { entry }) => total + entry.guesses.length, 0);
	const month = topBy(months);
	const weekday = topBy(weekdays);
	const summary: Omit<YearlySummary, 'playerClass'> = {
		year,
		modes: summaries,
		modesPlayed: played.length,
		daysPlayed: days.length,
		totalWins,
		losses: all.length - totalWins,
		winRate: all.length > 0 ? totalWins / all.length : null,
		totalGuesses,
		averageGuesses: totalWins > 0 ? wonGuesses / totalWins : null,
		distribution: Array.from(distribution, (count) => count ?? 0),
		favourite,
		firstTries: won
			.filter(({ entry }) => entry.guesses.length === 1 && entry.answer)
			.map(({ mode, entry }) => ({ mode: mode.name, answer: entry.answer!, day: entry.day }))
			.sort((a, b) => a.day.localeCompare(b.day)),
		longestStreak: longestRun(won.map(({ entry }) => entry.day)),
		bestModeStreak,
		busiestMonth: month && { month: month.key, days: month.count },
		busiestWeekday: weekday && { weekday: weekday.key, days: weekday.count },
		timeOfDay: topBy(times)?.key ?? null,
		nemesis,
		// A name guessed once says nothing about a habit.
		comfortPick: comfort && comfort.count >= 2 ? { name: comfort.key, count: comfort.count } : null,
		perfectDays: Object.values(calendar).filter((day) => day.won === modes.length).length,
		calendar
	};
	return { ...summary, playerClass: pickYearlyClass(summary, modes.length) };
}

export function readSnapshot(storage: ReadStorage, year: number): YearlySnapshot | null {
	try {
		const parsed = JSON.parse(storage.getItem(snapshotKey(year)) ?? 'null') as YearlySnapshot | null;
		return parsed?.v === 1 && parsed.summary?.year === year ? parsed : null;
	} catch {
		return null;
	}
}

/**
 * The first view of a year with data is saved and reused, so Wrapped doesn't change
 * while the player keeps playing in December. A year with no data is never saved.
 */
export function loadYearlyWrapped(
	storage: SnapshotStorage,
	modes: YearlyMode[],
	year: number,
	now: Date
): YearlySnapshot {
	const saved = readSnapshot(storage, year);
	if (saved) return saved;
	const snapshot: YearlySnapshot = {
		v: 1,
		takenAt: now.toISOString(),
		summary: buildYearlyWrapped(storage, modes, year)
	};
	if (snapshot.summary.daysPlayed > 0) {
		// Not being able to save only means the next view is rebuilt.
		try {
			storage.setItem(snapshotKey(year), JSON.stringify(snapshot));
		} catch {}
	}
	return snapshot;
}

/** Clearing statistics also drops saved Wrapped snapshots, so Wrapped matches what's left. */
export function clearSnapshots(storage: Pick<Storage, 'length' | 'key' | 'removeItem'>) {
	const keys: string[] = [];
	for (let i = 0; i < storage.length; i++) {
		const key = storage.key(i);
		if (key?.startsWith(SNAPSHOT_PREFIX)) keys.push(key);
	}
	for (const key of keys) storage.removeItem(key);
}

export function buildYearlyShareText(summary: YearlySummary, url: string): string {
	const lines = [
		`My TF2DLE Wrapped ${summary.year}`,
		`📅 ${summary.daysPlayed} ${summary.daysPlayed === 1 ? 'day' : 'days'} played`,
		`🏆 ${summary.totalWins} ${summary.totalWins === 1 ? 'win' : 'wins'}`
	];
	if (summary.winRate !== null) lines.push(`📈 ${Math.round(summary.winRate * 100)}% win rate`);
	if (summary.longestStreak > 1) lines.push(`🔥 ${summary.longestStreak}-day streak`);
	if (summary.firstTries.length > 0)
		lines.push(
			`🎯 ${summary.firstTries.length} first-try ${summary.firstTries.length === 1 ? 'win' : 'wins'}`
		);
	lines.push(`🎩 Class: ${summary.playerClass.name}`, url);
	return lines.join('\n');
}
