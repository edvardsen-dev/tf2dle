import { db } from '#lib/server/prisma.ts';
import { createMetricsRepository } from '#lib/features/metrics/repositories/metrics.prisma.server.ts';
import { GetMetricsLoggingService } from '#lib/features/metrics/get-logging/service.server.ts';

export const getMetricsLogging = new GetMetricsLoggingService(createMetricsRepository(db));
