import { db } from '#lib/server/prisma.ts';
import { createLogsRepository } from '#lib/features/admin-logs/repositories/logs.prisma.server.ts';
import { RecordLogService } from '#lib/features/admin-logs/record/service.server.ts';

export const recordLog = new RecordLogService({
	repo: createLogsRepository(db),
	now: () => new Date(),
	onError: (error) => console.error('Could not record selection log', error)
});

// Compatibility for the game selection-log adapter while its import remains in use.
export const selectionLog = {
	log: (event: string, message: string) => recordLog.execute({ event, message })
};
