import { randomInt } from 'node:crypto';
import type { GetRandomItem } from '#lib/common/random.ts';

export const getRandomItem: GetRandomItem = (items) => {
	if (!items.length) throw new Error('Cannot select a random item from an empty list');
	return items[randomInt(items.length)]!;
};
