import type { LogsPage } from '#lib/features/admin-logs/contracts.ts';

interface Repository {
	list(
		limit: number,
		afterId: number | null
	): Promise<Array<{ id: number; createdAt: Date; event: string; message: string }>>;
}

export class ListAdminLogsService {
	constructor(private readonly repo: Repository) {}
	async execute(
		input: { limit?: string | number | null; afterId?: string | number | null } = {}
	): Promise<LogsPage> {
		const requestedLimit = Number(input.limit);
		const limit =
			Number.isInteger(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 100) : 30;
		const requestedCursor = Number(input.afterId);
		const afterId =
			Number.isInteger(requestedCursor) && requestedCursor > 0 ? requestedCursor : null;
		const logs = await this.repo.list(limit + 1, afterId);
		const items = logs
			.slice(0, limit)
			.map((log) => ({ ...log, createdAt: log.createdAt.toISOString() }));
		return { items, nextCursor: items.at(-1)?.id ?? null, hasMore: logs.length > limit };
	}
}
