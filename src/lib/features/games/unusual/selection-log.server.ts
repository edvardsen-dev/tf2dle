import { logSelection } from '#lib/features/games/common/selection-log.server.ts';
import type { UnusualSelection } from '#lib/features/games/unusual/model.server.ts';

export const logUnusualSelection = (selection: UnusualSelection) =>
	logSelection(
		'Unusual',
		`Selected unusual: ${selection.name} with rotation ${selection.rotation} degrees`
	);
