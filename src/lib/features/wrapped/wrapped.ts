// Builds the yearly Wrapped summary from what each game mode already keeps in local storage.
// Saved stats have no dates, so every number here is all-time for this browser.
// See docs/plans/wrapped-history.md for the history log that will make a real yearly Wrapped possible.

/**
 * Wrapped is only available in December (UTC, like the daily reset). It switches itself
 * on every December 1st and off on January 1st, with no deploy needed.
 */
export function isWrappedSeason(now: Date): boolean {
	return now.getUTCMonth() === 11;
}

export function wrappedYear(now: Date): number {
	return now.getUTCFullYear();
}

export interface WrappedMode {
	mode: string;
	name: string;
	prefix: string;
}

export interface ModeSummary {
	mode: string;
	name: string;
	wins: number;
	/** Guesses spent on won games only: losses and unfinished days are never saved. */
	guesses: number;
	averageGuesses: number | null;
	firstTryWins: number;
	hardestWin: number | null;
	streak: number;
	/** wins[i] is the number of wins that took i + 1 guesses. */
	distribution: number[];
}

export interface WrappedClass {
	name: string;
	tagline: string;
}

export interface WrappedSummary {
	modes: ModeSummary[];
	totalWins: number;
	totalGuesses: number;
	modesPlayed: number;
	averageGuesses: number | null;
	firstTryWins: number;
	favourite: ModeSummary | null;
	bestMode: ModeSummary | null;
	toughestMode: ModeSummary | null;
	hardestWin: { mode: ModeSummary; guesses: number } | null;
	bestStreak: { mode: ModeSummary; streak: number } | null;
	distribution: number[];
	playerClass: WrappedClass;
}

/** Wins needed before the class says something about the player's style. */
export const MIN_WINS_FOR_CLASS = 5;

type Storage = Pick<globalThis.Storage, 'getItem'>;

function readJson(storage: Storage, key: string): unknown {
	try {
		const raw = storage.getItem(key);
		return raw === null ? null : JSON.parse(raw);
	} catch {
		return null;
	}
}

function readStats(storage: Storage, prefix: string): number[] {
	const stats = readJson(storage, `${prefix}_stats`);
	if (!Array.isArray(stats)) return [];
	return stats.map((value) =>
		typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
	);
}

/** A saved streak only still counts if the last win was today or yesterday (UTC), as in the games. */
function readStreak(storage: Storage, prefix: string, today: string): number {
	const streak = readJson(storage, `${prefix}_streak`);
	const lastEvent = readJson(storage, `${prefix}_last_event`) as {
		event?: unknown;
		date?: unknown;
	} | null;
	if (typeof streak !== 'number' || streak <= 0 || !lastEvent || lastEvent.event !== 'won')
		return 0;
	if (typeof lastEvent.date !== 'string' || Number.isNaN(Date.parse(lastEvent.date))) return 0;
	const day = new Date(lastEvent.date).toISOString().slice(0, 10);
	const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000)
		.toISOString()
		.slice(0, 10);
	return day === today || day === yesterday ? Math.floor(streak) : 0;
}

function summariseMode(storage: Storage, mode: WrappedMode, today: string): ModeSummary {
	const distribution = readStats(storage, mode.prefix);
	const wins = distribution.reduce((total, count) => total + count, 0);
	const guesses = distribution.reduce((total, count, index) => total + count * (index + 1), 0);
	const lastWinIndex = distribution.findLastIndex((count) => count > 0);
	return {
		mode: mode.mode,
		name: mode.name,
		wins,
		guesses,
		averageGuesses: wins > 0 ? guesses / wins : null,
		firstTryWins: distribution[0] ?? 0,
		hardestWin: lastWinIndex === -1 ? null : lastWinIndex + 1,
		streak: readStreak(storage, mode.prefix, today),
		distribution
	};
}

function pickBy<T>(items: T[], score: (item: T) => number): T | null {
	let best: T | null = null;
	for (const item of items) if (best === null || score(item) > score(best)) best = item;
	return best;
}

export function pickClass(summary: Omit<WrappedSummary, 'playerClass'>): WrappedClass {
	const { totalWins, firstTryWins, averageGuesses, modesPlayed, bestStreak } = summary;
	if (totalWins === 0) return { name: 'Civilian', tagline: 'Yet to join the fight.' };
	// Too few wins to say anything about how someone plays.
	if (totalWins < MIN_WINS_FOR_CLASS)
		return {
			name: 'Recruit',
			tagline: 'Fresh out of the respawn room, with plenty of fights ahead.'
		};
	if (totalWins >= 10 && firstTryWins / totalWins >= 0.2)
		return { name: 'Sniper', tagline: 'Picks the answer off on the first shot.' };
	if ((bestStreak?.streak ?? 0) >= 14)
		return { name: 'Engineer', tagline: 'Built a streak and kept it running.' };
	if (modesPlayed >= 5) return { name: 'Spy', tagline: 'Comfortable in every disguise.' };
	if (averageGuesses !== null && averageGuesses <= 3)
		return { name: 'Scout', tagline: 'Fast, sharp and never stays still.' };
	if (averageGuesses !== null && averageGuesses >= 6)
		return { name: 'Heavy', tagline: 'Slow and steady, but it always goes down.' };
	if (totalWins >= 100) return { name: 'Soldier', tagline: 'Shows up for duty, day after day.' };
	return { name: 'Demoman', tagline: 'A bit of chaos, plenty of wins.' };
}

export function buildWrapped(
	storage: Storage,
	modes: WrappedMode[],
	today: string
): WrappedSummary {
	const summaries = modes.map((mode) => summariseMode(storage, mode, today));
	const played = summaries.filter((mode) => mode.wins > 0);
	const totalWins = played.reduce((total, mode) => total + mode.wins, 0);
	const totalGuesses = played.reduce((total, mode) => total + mode.guesses, 0);
	const length = Math.max(0, ...played.map((mode) => mode.distribution.length));
	const distribution = Array.from({ length }, (_, index) =>
		played.reduce((total, mode) => total + (mode.distribution[index] ?? 0), 0)
	);
	const best = played.length > 1 ? pickBy(played, (mode) => -(mode.averageGuesses ?? 0)) : null;
	const toughest = played.length > 1 ? pickBy(played, (mode) => mode.averageGuesses ?? 0) : null;
	// Only name a best and toughest mode when their averages actually differ.
	const spread = best && toughest && best.averageGuesses !== toughest.averageGuesses;
	const hardest = pickBy(played, (mode) => mode.hardestWin ?? 0);
	const streak = pickBy(
		summaries.filter((mode) => mode.streak > 0),
		(mode) => mode.streak
	);
	const summary = {
		modes: summaries,
		totalWins,
		totalGuesses,
		modesPlayed: played.length,
		averageGuesses: totalWins > 0 ? totalGuesses / totalWins : null,
		firstTryWins: played.reduce((total, mode) => total + mode.firstTryWins, 0),
		favourite: pickBy(played, (mode) => mode.wins),
		bestMode: spread ? best : null,
		toughestMode: spread ? toughest : null,
		hardestWin: hardest?.hardestWin ? { mode: hardest, guesses: hardest.hardestWin } : null,
		bestStreak: streak ? { mode: streak, streak: streak.streak } : null,
		distribution
	};
	return { ...summary, playerClass: pickClass(summary) };
}

export function buildWrappedShareText(summary: WrappedSummary, year: number, url: string): string {
	const lines = [
		`My TF2DLE Wrapped ${year}`,
		`🏆 ${summary.totalWins} ${summary.totalWins === 1 ? 'win' : 'wins'}`
	];
	if (summary.favourite) lines.push(`⭐ Favourite mode: ${summary.favourite.name}`);
	if (summary.firstTryWins > 0)
		lines.push(
			`🎯 ${summary.firstTryWins} first-try ${summary.firstTryWins === 1 ? 'win' : 'wins'}`
		);
	if (summary.averageGuesses !== null)
		lines.push(`📊 ${summary.averageGuesses.toFixed(1)} guesses per win`);
	lines.push(`🎩 Class: ${summary.playerClass.name}`, url);
	return lines.join('\n');
}
