import { db } from '#lib/server/prisma.ts';
import { createMetricsRepository } from '#lib/features/metrics/repositories/metrics.prisma.server.ts';
import { RecordGameGuessService } from '#lib/features/metrics/record-guess/service.server.ts';

export const recordGameGuess = new RecordGameGuessService({
	repo: createMetricsRepository(db),
	onError: (message, error) => console.error(message, error)
});
