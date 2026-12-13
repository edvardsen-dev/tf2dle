import type { GetRandomItem } from '#lib/common/random.ts';
import type { Unusual, UnusualSelection } from '#lib/features/games/unusual/model.server.ts';

export function selectUnusual(catalog: readonly Unusual[], pick: GetRandomItem): UnusualSelection {
	const item = pick(catalog);
	return {
		name: item.name,
		thumbnail: item.image,
		series: item.series,
		rotation: pick([0, 90, 180, 270])
	};
}
