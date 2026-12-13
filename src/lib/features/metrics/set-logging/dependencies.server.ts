import { db } from '#lib/server/prisma.ts';
import { createMetricsRepository } from '#lib/features/metrics/repositories/metrics.prisma.server.ts';
import { SetMetricsLoggingService } from '#lib/features/metrics/set-logging/service.server.ts';

export const setMetricsLogging = new SetMetricsLoggingService(createMetricsRepository(db));
