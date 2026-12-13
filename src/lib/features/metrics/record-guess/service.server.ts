import { normalizeAttemptNumber, type GameMode } from '#lib/server/metricsUtils.ts';

export interface GuessMetricInput {
	mode: GameMode;
	day: string;
	attempt: unknown;
	correct: boolean;
}

export interface GuessMetricRow {
	day: string;
	mode: GameMode;
	starts: number;
	guesses: number;
	wins: number;
	totalGuessesToWin: number;
}

interface Dependencies {
	repo: {
		isLoggingEnabled(): Promise<boolean>;
		upsertGuess(row: GuessMetricRow): Promise<void>;
	};
	onError: (message: string, error: unknown) => void;
}

export class RecordGameGuessService {
	constructor(private readonly deps: Dependencies) {}

	async execute(input: GuessMetricInput): Promise<void> {
		try {
			if (!(await this.deps.repo.isLoggingEnabled())) return;
			const attempt = normalizeAttemptNumber(input.attempt);
			await this.deps.repo.upsertGuess({
				day: input.day,
				mode: input.mode,
				starts: attempt === 1 ? 1 : 0,
				guesses: 1,
				wins: input.correct ? 1 : 0,
				totalGuessesToWin: input.correct ? attempt : 0
			});
		} catch (error) {
			try {
				this.deps.onError('Could not record game metrics', error);
			} catch {
				/* Recording remains best-effort. */
			}
		}
	}
}
