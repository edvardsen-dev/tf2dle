import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now, formatTimestamp } from '#lib/features/games/common/runtime.server.ts';
import { warpaintCatalog } from '#lib/features/games/repositories/catalogs/warpaint.server.ts';
import { createWarpaintRepository } from '#lib/features/games/repositories/warpaint.prisma.server.ts';
import { selectWarpaint } from '#lib/features/games/warpaint/select-answer.server.ts';
import { compareWarpaint } from '#lib/features/games/submit-guess/warpaint.server.ts';
import { SubmitGuessService } from '#lib/features/games/submit-guess/service.server.ts';
import { SubmitWarpaintGuessService } from '#lib/features/games/submit-guess/warpaint-service.server.ts';
import { recordGameGuess } from '#lib/features/metrics/record-guess/dependencies.server.ts';

export const submitWarpaintGuessService = new SubmitWarpaintGuessService({
	isKnownGuess: (guess) => warpaintCatalog.some((item) => item.name === guess),
	submit: new SubmitGuessService({
		repo: createWarpaintRepository(db),
		choose: () => selectWarpaint(warpaintCatalog, getRandomItem),
		compare: (input, daily, day) => compareWarpaint(input, daily, day, warpaintCatalog),
		now,
		formatTimestamp,
		metrics: { recordGuess: (event) => recordGameGuess.execute(event) },
		mode: 'warpaint',
		onSelected: () => {}
	})
});
