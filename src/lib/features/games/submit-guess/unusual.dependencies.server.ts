import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now, formatTimestamp } from '#lib/features/games/common/runtime.server.ts';
import { unusualCatalog } from '#lib/features/games/repositories/catalogs/unusual.server.ts';
import { createUnusualRepository } from '#lib/features/games/repositories/unusual.prisma.server.ts';
import { selectUnusual } from '#lib/features/games/unusual/select-answer.server.ts';
import { logUnusualSelection } from '#lib/features/games/unusual/selection-log.server.ts';
import { compareUnusual } from '#lib/features/games/submit-guess/unusual.server.ts';
import { SubmitGuessService } from '#lib/features/games/submit-guess/service.server.ts';
import { recordGameGuess } from '#lib/features/metrics/record-guess/dependencies.server.ts';

export const submitUnusualGuessService = new SubmitGuessService({
	repo: createUnusualRepository(db),
	choose: () => selectUnusual(unusualCatalog, getRandomItem),
	compare: (input, daily) => compareUnusual(input, daily, unusualCatalog),
	now,
	formatTimestamp,
	metrics: { recordGuess: (event) => recordGameGuess.execute(event) },
	mode: 'unusual',
	onSelected: logUnusualSelection
});
