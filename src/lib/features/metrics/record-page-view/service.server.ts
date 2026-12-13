interface Dependencies {
	repo: {
		isLoggingEnabled(): Promise<boolean>;
		upsertPageView(day: string, path: string): Promise<void>;
	};
	now: () => Date;
	onError: (message: string, error: unknown) => void;
}

export class RecordPageViewService {
	constructor(private readonly deps: Dependencies) {}
	async execute(path: string): Promise<void> {
		try {
			const day = this.deps.now().toISOString().slice(0, 10);
			if (!(await this.deps.repo.isLoggingEnabled())) return;
			await this.deps.repo.upsertPageView(day, path);
		} catch (error) {
			try {
				this.deps.onError('Could not record page metrics', error);
			} catch {
				/* Recording remains best-effort. */
			}
		}
	}
}
