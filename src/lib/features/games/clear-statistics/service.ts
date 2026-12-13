export class ClearStatisticsService {
	constructor(private readonly repository: { clearStatistics(): void }) {}
	execute() { this.repository.clearStatistics(); }
}
