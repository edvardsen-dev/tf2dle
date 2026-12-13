export class SetMetricsLoggingService {
	constructor(private readonly repo: { setLoggingEnabled(enabled: boolean): Promise<boolean> }) {}
	execute(enabled: boolean) {
		return this.repo.setLoggingEnabled(enabled);
	}
}
