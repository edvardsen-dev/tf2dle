import type { GuessInput, GuessResult, LoadedGame, GameModeId } from '#lib/features/games/contracts.ts';
import type { RecordGuessService } from '#lib/features/games/record-guess/service.ts';

export interface ClientConfig<C, R extends GuessResult, G, E extends object> {
	mode: GameModeId;
	initialExtra: (current: C) => E;
	extraKeys: { [K in keyof E]: string };
	record: RecordGuessService<R, G, E>;
	count: (current: C) => number;
	name: (guess: G) => string;
	image: (guess: G, current: C) => string;
}

export interface GameQuery<C> extends PromiseLike<LoadedGame<C>> {
	refresh(): Promise<void>;
}
export interface YesterdayQuery extends PromiseLike<string> { refresh(): Promise<void>; }
export type SubmitGuess<R> = (input: GuessInput) => Promise<R>;
