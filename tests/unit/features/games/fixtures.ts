import type { Weapon } from '#lib/features/games/weapon/model.server.ts';
import type { Warpaint } from '#lib/features/games/warpaint/model.server.ts';

export const weapon = (name: string, overrides: Partial<Weapon> = {}): Weapon => ({
	name,
	// Real weapons store their Wiki image path here, never the CDN file name.
	image: `/w/images/thumb/0/00/Item_icon_${name}.png/100px-Item_icon_${name}.png`,
	link: '',
	killIcon: null,
	releaseDate: 'unknown',
	usedBy: ['Scout'],
	slot: ['Primary'],
	ammoLoaded: null,
	ammoCarried: null,
	reloadType: null,
	qualities: ['Unique'],
	attributes: [
		{ text: 'header', variant: 'neutral' },
		{ text: `${name} first`, variant: 'positive' },
		{ text: `${name} second`, variant: 'negative' },
		{ text: `${name} third`, variant: 'neutral' }
	],
	...overrides
});

export const paint = (name: string, collection = 'Alpha', grade = 'Mercenary'): Warpaint => ({
	name,
	image: `${name}.png`,
	collection,
	grade,
	wear: '',
	releaseDate: '',
	link: ''
});

export const firstItem = <T>(items: readonly T[]): T => items[0]!;
export const now = () => new Date('2026-10-18T23:59:59.999Z');
export const noop = () => {};
