import type { GetRandomItem } from '#lib/common/random.ts';
import type { Warpaint, WarpaintSelection } from '#lib/features/games/warpaint/model.server.ts';

export function selectWarpaint(
	catalog: readonly Warpaint[],
	pick: GetRandomItem
): WarpaintSelection {
	return { name: pick(catalog).name };
}
