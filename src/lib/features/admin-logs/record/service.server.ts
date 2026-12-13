interface Dependencies {
	repo: { create(entry: { createdAt: Date; event: string; message: string }): Promise<void> };
	now: () => Date;
	onError: (error: unknown) => void;
}

export class RecordLogService {
	constructor(private readonly deps: Dependencies) {}
	async execute(input: { event: string; message: string }): Promise<void> {
		try {
			await this.deps.repo.create({ ...input, createdAt: this.deps.now() });
		} catch (error) {
			try {
				this.deps.onError(error);
			} catch {
				/* Logging must not break the operation. */
			}
		}
	}
}
