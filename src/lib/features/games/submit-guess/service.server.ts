import { utcDay, type DayKey } from '#lib/common/time.ts';
import { resolveDaily, type DailyStore } from '#lib/features/games/common/daily.server.ts';
import type { Evaluation, GameModeId, GuessInput } from '#lib/features/games/contracts.ts';

export interface SubmitGuessRepository<Daily, Selection> extends DailyStore<Daily, Selection> {
	incrementWins(day: DayKey): Promise<void>;
}

export interface GuessMetrics {
	recordGuess(event: {
		mode: GameModeId;
		day: DayKey;
		attempt: number;
		correct: boolean;
	}): Promise<void>;
}

interface Dependencies<Daily, Selection, Feedback> {
	repo: SubmitGuessRepository<Daily, Selection>;
	choose: () => Selection;
	compare: (input: GuessInput, daily: Daily, day: DayKey) => Evaluation<Feedback>;
	now: () => Date;
	formatTimestamp: (date: Date) => string;
	metrics: GuessMetrics;
	mode: GameModeId;
	onSelected: (selection: Selection) => void;
}

export class SubmitGuessService<Daily, Selection, Feedback extends { correct: boolean }> {
	constructor(private readonly deps: Dependencies<Daily, Selection, Feedback>) {}

	async execute(input: GuessInput): Promise<Evaluation<Feedback & { guessedAt: string }>> {
		const now = this.deps.now();
		const day = utcDay(now);
		if (input.expectedDay !== undefined && input.expectedDay !== day) {
			return { ok: false, reason: 'stale-day' };
		}
		const daily = await resolveDaily(this.deps.repo, day, this.deps.choose, this.deps.onSelected);
		const result = this.deps.compare(input, daily, day);
		if (!result.ok) return result;
		if (result.value.correct) await this.deps.repo.incrementWins(day);
		await this.deps.metrics.recordGuess({
			mode: this.deps.mode,
			day,
			attempt: input.numberOfGuesses,
			correct: result.value.correct
		});
		return { ok: true, value: { ...result.value, guessedAt: this.deps.formatTimestamp(now) } };
	}
}
