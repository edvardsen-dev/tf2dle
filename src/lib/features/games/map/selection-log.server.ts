import { logSelection } from '#lib/features/games/common/selection-log.server.ts';
import type { MapSelection } from '#lib/features/games/map/model.server.ts';

export const logMapSelection = (selection: MapSelection) =>
	logSelection('map', `Selected map: ${selection.name}`);
