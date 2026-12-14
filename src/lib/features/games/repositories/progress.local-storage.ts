import { emptyProgress, HISTORY_LIMIT, type HistoryEntry, type Progress } from '#lib/features/games/common/progress.ts';

export type ProgressStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export class LocalProgressRepository<G, E extends object> {
	constructor(
		private readonly storage: ProgressStorage,
		private readonly prefix: string,
		private readonly extraKeys: { [K in keyof E]: string }
	) {}
	read(initialExtra: E): Progress<G, E> {
		const read = <T>(key: string, fallback: T): T => {
			const raw = this.storage.getItem(key);
			if (raw === null) return fallback;
			return JSON.parse(raw) as T;
		};
		const fallback = emptyProgress<G, E>(initialExtra);
		const guesses = read(`${this.prefix}_guesses`, fallback.guesses);
		const stats = read(`${this.prefix}_stats`, fallback.stats);
		const lastEvent = read(`${this.prefix}_last_event`, fallback.lastEvent);
		const streak = read(`${this.prefix}_streak`, 0);
		if (!Array.isArray(guesses) || !Array.isArray(stats) || stats.some(v => v !== null && (typeof v !== 'number' || !Number.isFinite(v))) ||
			typeof streak !== 'number' || (lastEvent !== null &&
			(!['won', 'guessed'].includes(lastEvent.event) || typeof lastEvent.date !== 'string' || Number.isNaN(Date.parse(lastEvent.date))))) {
			throw new Error('Invalid saved progress');
		}
		const extra = { ...initialExtra };
		for (const key of Object.keys(this.extraKeys) as Array<keyof E>) extra[key] = read(this.extraKeys[key], initialExtra[key]);
		return { guesses, stats, lastEvent, streak, history: readHistory(this.storage, this.prefix), extra };
	}
	save(progress: Progress<G, E>, won: boolean) {
		const write = (key: string, value: unknown) => this.storage.setItem(key, JSON.stringify(value));
		write(`${this.prefix}_guesses`, progress.guesses);
		for (const key of Object.keys(this.extraKeys) as Array<keyof E>) write(this.extraKeys[key], progress.extra[key]);
		write(`${this.prefix}_streak`, progress.streak);
		if (won) write(`${this.prefix}_stats`, progress.stats);
		write(`${this.prefix}_last_event`, progress.lastEvent);
		write(`${this.prefix}_history`, progress.history.slice(-HISTORY_LIMIT));
	}
	clearStatistics() {
		this.storage.removeItem(`${this.prefix}_stats`);
		this.storage.removeItem(`${this.prefix}_history`);
	}
}

// A broken history must never block the game, so it falls back to empty instead of throwing.
export function readHistory(storage: Pick<Storage, 'getItem'>, prefix: string): HistoryEntry[] {
	try {
		const parsed: unknown = JSON.parse(storage.getItem(`${prefix}_history`) ?? '[]');
		return Array.isArray(parsed) ? parsed.filter(isHistoryEntry).slice(-HISTORY_LIMIT) : [];
	} catch { return []; }
}

function isHistoryEntry(value: unknown): value is HistoryEntry {
	const e = value as HistoryEntry;
	return typeof e === 'object' && e !== null && e.v === 1 && typeof e.day === 'string' &&
		Array.isArray(e.guesses) && e.guesses.every(g => typeof g === 'string') && typeof e.won === 'boolean' &&
		typeof e.firstGuessAt === 'string' && (e.answer === null || typeof e.answer === 'string') &&
		(e.finishedAt === null || typeof e.finishedAt === 'string');
}
