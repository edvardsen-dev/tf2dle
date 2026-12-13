import { db } from '#lib/server/prisma.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { now, formatTimestamp } from '#lib/features/games/common/runtime.server.ts';
import { mapCatalog } from '#lib/features/games/repositories/catalogs/map.server.ts';
import { createMapRepository } from '#lib/features/games/repositories/map.prisma.server.ts';
import { selectMap } from '#lib/features/games/map/select-answer.server.ts';
import { logMapSelection } from '#lib/features/games/map/selection-log.server.ts';
import { compareMap } from '#lib/features/games/submit-guess/map.server.ts';
import { SubmitGuessService } from '#lib/features/games/submit-guess/service.server.ts';
import { recordGameGuess } from '#lib/features/metrics/record-guess/dependencies.server.ts';

export const submitMapGuessService = new SubmitGuessService({
	repo: createMapRepository(db),
	choose: () => selectMap(mapCatalog, getRandomItem, Math.random),
	compare: (input, daily, day) => compareMap(input, daily, mapCatalog, Number(day.slice(0, 4))),
	now,
	formatTimestamp,
	metrics: { recordGuess: (event) => recordGameGuess.execute(event) },
	mode: 'map',
	onSelected: logMapSelection
});
