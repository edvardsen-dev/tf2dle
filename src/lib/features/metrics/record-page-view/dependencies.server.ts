import { db } from '#lib/server/prisma.ts';
import { createMetricsRepository } from '#lib/features/metrics/repositories/metrics.prisma.server.ts';
import { RecordPageViewService } from '#lib/features/metrics/record-page-view/service.server.ts';

export const recordPageView = new RecordPageViewService({
	repo: createMetricsRepository(db),
	now: () => new Date(),
	onError: (message, error) => console.error(message, error)
});
