import type { GetRandomItem } from '#lib/common/random.ts';
import type { Cosmetic, CosmeticSelection } from '#lib/features/games/cosmetic/model.server.ts';

export function selectCosmetic(
	catalog: readonly Cosmetic[],
	pick: GetRandomItem
): CosmeticSelection {
	const item = pick(catalog);
	return {
		name: item.name,
		thumbnail: item.image,
		usedBy: item.usedBy,
		rotation: pick([0, 90, 180, 270])
	};
}
