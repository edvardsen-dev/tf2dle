import { emptyProgress, type Progress } from '#lib/features/games/common/progress.ts';
import type { ClientConfig, SubmitGuess } from '#lib/features/games/common/client-config.ts';
import type { GuessResult, LoadedGame } from '#lib/features/games/contracts.ts';
import { RestoreProgressService } from '#lib/features/games/restore-progress/service.ts';
import type { LocalProgressRepository } from '#lib/features/games/repositories/progress.local-storage.ts';

export class GameController<C, R extends GuessResult, G, E extends object> {
	progress = $state.raw<Progress<G, E>>();
	game = $state.raw<LoadedGame<C>>();
	pending = $state(false);
	pendingGuess = $state<string | null>(null);
	loading = $state(true);
	loadError = $state(false);
	actionError = $state<string | null>(null);
	storageError = $state<string | null>(null);
	won = $state(false);
	openVictoryDialog = $state(false);
	count = $state(0);
	private active = true;
	private timer: ReturnType<typeof setTimeout> | undefined;
	private refreshTask: Promise<boolean> | undefined;
	constructor(private readonly deps: {
		config: ClientConfig<C, R, G, E>;
		repository: LocalProgressRepository<G, E>;
		load: () => Promise<LoadedGame<C>>;
		submit: SubmitGuess<R>;
		now: () => string;
		revealDelay: () => number;
	}) {}
	refresh = (): Promise<boolean> => {
		if (this.refreshTask) return this.refreshTask;
		this.refreshTask = this.load().finally(() => { this.refreshTask = undefined; });
		return this.refreshTask;
	};
	private async load() {
		if (this.pending) return false;
		this.loading = true;
		this.loadError = false;
		let game: LoadedGame<C>;
		try { game = await this.deps.load(); }
		catch { if (this.active) { this.loadError = true; this.loading = false; } return false; }
		if (!this.active) return false;
		const changed = this.game?.day !== game.day;
		if (changed) {
			clearTimeout(this.timer);
			this.openVictoryDialog = false;
			const initial = this.deps.config.initialExtra(game.current);
			let saved = this.progress ?? emptyProgress<G, E>(initial);
			if (!this.progress) {
				try { saved = this.deps.repository.read(initial); }
				catch { this.storageError = 'Saved progress could not be read. You can play, but progress may not survive a refresh.'; }
			}
			const restored = new RestoreProgressService<G, E>().execute(saved, game.day, initial);
			this.progress = restored.progress;
			this.won = restored.won;
		}
		this.game = game;
		this.count = this.deps.config.count(game.current);
		this.loading = false;
		return true;
	}
	checkDay = async () => {
		if (this.active && !this.pending && this.game && this.deps.now() !== this.game.day) await this.refresh();
	};
	clearStatistics() {
		if (this.progress) this.progress = { ...this.progress, stats: [], history: [] };
	}
	private acceptedWin() { return this.progress?.lastEvent?.event === 'won'; }
	submit = async (name: string): Promise<boolean> => {
		if (!this.active || this.pending || this.loading || !this.game || !this.progress || this.progress.lastEvent?.event === 'won') return false;
		this.actionError = null;
		if (this.deps.now() !== this.game.day) {
			const oldDay = this.game.day;
			if (!await this.refresh()) return false;
			if (this.game.day !== oldDay) {
				this.actionError = 'A new daily puzzle is ready. Review the clues and submit your guess again.';
				return false;
			}
		}
		if (!this.active || this.pending || this.acceptedWin()) return false;
		this.pending = true;
		this.pendingGuess = name;
		const captured = this.progress;
		const day = this.game.day;
		let result: R;
		try { result = await this.deps.submit({ guess: name, numberOfGuesses: captured.guesses.length + 1, expectedDay: day }); }
		catch (error) {
			if (this.active) {
				this.pending = false;
				this.pendingGuess = null;
				if ((error as { status?: number })?.status === 409) {
					await this.refresh();
					if (this.active) this.actionError = 'The daily puzzle changed. Review the clues and submit your guess again.';
				} else this.actionError = 'Could not check your guess. Your selection is still here. Please try again.';
			}
			return false;
		}
		const next = this.deps.config.record.execute({ ...captured, stats: this.progress?.stats ?? captured.stats, history: this.progress?.history ?? captured.history }, result, name, day);
		let storageFailed = false;
		try { this.deps.repository.save(next, result.correct); }
		catch { storageFailed = true; }
		// Accepted results are persisted even when navigation has destroyed the view.
		if (!this.active) return true;
		this.progress = next;
		this.pending = false;
		this.pendingGuess = null;
		if (storageFailed) this.storageError = 'Your guess was accepted, but could not be saved on this device. Progress may not survive a refresh.';
		if (result.correct) {
			this.count += 1;
			const reveal = () => { if (this.active && this.game?.day === day) { this.won = true; this.openVictoryDialog = true; } };
			const delay = this.deps.revealDelay();
			if (delay === 0) reveal(); else this.timer = setTimeout(reveal, delay);
		}
		return true;
	};
	destroy() { this.active = false; clearTimeout(this.timer); }
}
