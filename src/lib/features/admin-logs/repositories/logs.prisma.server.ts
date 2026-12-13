import type { PrismaClient } from '#lib/server/generated/prisma/client.ts';

export function createLogsRepository(db: Pick<PrismaClient, 'logs'>) {
	return {
		async create(entry: { createdAt: Date; event: string; message: string }) {
			await db.logs.create({ data: entry });
		},
		list(limit: number, afterId: number | null) {
			return db.logs.findMany({
				where: afterId ? { id: { lt: afterId } } : undefined,
				orderBy: { id: 'desc' },
				take: limit
			});
		}
	};
}
