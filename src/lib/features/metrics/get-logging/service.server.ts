export class GetMetricsLoggingService {
	constructor(private readonly repo: { isLoggingEnabled(): Promise<boolean> }) {}
	execute() {
		return this.repo.isLoggingEnabled();
	}
}
