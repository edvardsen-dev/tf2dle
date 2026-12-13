import type { GetRandomItem } from '#lib/common/random.ts';
import type { GameMap, MapSelection } from '#lib/features/games/map/model.server.ts';

export function selectMap(
	catalog: readonly GameMap[],
	pick: GetRandomItem,
	random: () => number
): MapSelection {
	return {
		name: pick(catalog).name,
		startingPosX: Math.floor(random() * 1921),
		startingPosY: Math.floor(random() * 1081)
	};
}
