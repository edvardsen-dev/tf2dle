import { logSelection } from '#lib/features/games/common/selection-log.server.ts';
import type { CosmeticSelection } from '#lib/features/games/cosmetic/model.server.ts';

export const logCosmeticSelection = (selection: CosmeticSelection) =>
	logSelection(
		'Cosmetic',
		`Selected cosmetic: ${selection.name} with rotation ${selection.rotation} degrees`
	);
