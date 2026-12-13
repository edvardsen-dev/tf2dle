import { db } from '#lib/server/prisma.ts';
import { createMetricsRepository } from '#lib/features/metrics/repositories/metrics.prisma.server.ts';
import { GetDashboardService } from '#lib/features/metrics/get-dashboard/service.server.ts';

export const getDashboard = new GetDashboardService({
	repo: createMetricsRepository(db),
	now: () => new Date()
});
