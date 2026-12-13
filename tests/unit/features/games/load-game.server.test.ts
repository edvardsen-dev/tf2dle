// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { LoadCosmeticGameService } from '#lib/features/games/load-game/cosmetic-service.server.ts';
import { LoadUnusualGameService } from '#lib/features/games/load-game/unusual-service.server.ts';
import { LoadWeaponGameService } from '#lib/features/games/load-game/weapon-service.server.ts';
import { LoadWeaponTwoGameService } from '#lib/features/games/load-game/weapon-two-service.server.ts';
import { LoadMapGameService } from '#lib/features/games/load-game/map-service.server.ts';
import { LoadWarpaintGameService } from '#lib/features/games/load-game/warpaint-service.server.ts';
import { weapon, paint, now, noop } from './fixtures';

it('Weapon loads only the count without selecting or writing an answer', async () => {
	const findDaily = vi.fn(async () => null);
	const service = new LoadWeaponGameService({ repo: { findDaily }, catalog: [weapon('A')], now });
	expect(await service.execute()).toEqual({
		current: 0,
		options: [{ name: 'A', thumbnail: 'A.png' }],
		day: '2026-10-18'
	});
	expect(findDaily).toHaveBeenCalledWith('2026-10-18');
});

it('Cosmetic load uses catalog imagery, preserves the counter spelling and hides name and class', async () => {
	const daily = { name: 'Answer', thumbnail: 'old', rotation: 180, usedBy: 'stored', hasWon: 7 };
	const choose = vi.fn(() => daily);
	const saveDaily = vi.fn();
	const service = new LoadCosmeticGameService({
		repo: { findDaily: async () => daily, saveDaily },
		catalog: [{ name: 'Answer', image: 'current', usedBy: 'class' }],
		choose,
		now,
		onSelected: noop
	});
	expect(await service.execute()).toEqual({
		current: { cosmetic: { thumbnail: 'current', rotation: 180 }, numbersOfCorrectGuesses: 7 },
		options: [{ name: 'Answer', thumbnail: 'current' }],
		day: '2026-10-18'
	});
	expect(choose).not.toHaveBeenCalled();
	expect(saveDaily).not.toHaveBeenCalled();
});

it('Cosmetic load keeps stored imagery when an old answer is missing from the catalog', async () => {
	const daily = { name: 'Removed', thumbnail: 'old', rotation: 270, usedBy: 'stored', hasWon: 2 };
	const service = new LoadCosmeticGameService({
		repo: { findDaily: async () => daily, saveDaily: vi.fn() },
		catalog: [],
		choose: () => daily,
		now,
		onSelected: noop
	});
	expect((await service.execute()).current).toEqual({
		cosmetic: { thumbnail: 'old', rotation: 270 },
		numbersOfCorrectGuesses: 2
	});
});

it('Unusual initializes once with persisted metadata and exposes only the image, rotation, and count', async () => {
	const selection = { name: 'Effect', thumbnail: 'old', rotation: 90, series: 'hidden' };
	const saveDaily = vi.fn(async () => ({ ...selection, hasWon: 4 }));
	const onSelected = vi.fn();
	const service = new LoadUnusualGameService({
		repo: { findDaily: async () => null, saveDaily },
		catalog: [{ name: 'Effect', image: 'current', series: 'catalog hidden', type: '' }],
		choose: () => selection,
		now,
		onSelected
	});
	expect(await service.execute()).toEqual({
		current: { unusual: { thumbnail: 'current', rotation: 90 }, numberOfCorrectGuesses: 4 },
		options: [{ name: 'Effect', thumbnail: 'current' }],
		day: '2026-10-18'
	});
	expect(saveDaily).toHaveBeenCalledWith('2026-10-18', selection);
	expect(onSelected).toHaveBeenCalledWith(selection);
});

it('Unusual preserves the stored image fallback', async () => {
	const daily = { name: 'Removed', thumbnail: 'old', rotation: 90, series: 'stored', hasWon: 2 };
	const service = new LoadUnusualGameService({
		repo: { findDaily: async () => daily, saveDaily: vi.fn() },
		catalog: [],
		choose: () => daily,
		now,
		onSelected: noop
	});
	expect((await service.execute()).current).toEqual({
		unusual: { thumbnail: 'old', rotation: 90 },
		numberOfCorrectGuesses: 2
	});
});

it('Weapon 2 starts at attribute index one and lists all picker weapons without revealing the answer', async () => {
	const answer = weapon('Answer');
	const single = weapon('Single', { attributes: [{ text: 'only', variant: 'neutral' }] });
	const original = structuredClone(answer);
	const service = new LoadWeaponTwoGameService({
		repo: { findDaily: async () => ({ name: 'Answer', hasWon: 8 }), saveDaily: vi.fn() },
		catalog: [answer, single],
		choose: () => ({ name: 'Answer' }),
		now,
		onSelected: noop
	});
	expect(await service.execute()).toEqual({
		current: {
			weapon: {
				numberOfTotalAttributes: 3,
				attributes: [{ text: '___ first', variant: 'positive' }]
			},
			numberOfCorrectGuesses: 8
		},
		options: [
			{ name: 'Answer', thumbnail: 'Answer.png' },
			{ name: 'Single', thumbnail: 'Single.png' }
		],
		day: '2026-10-18'
	});
	expect(answer).toEqual(original);
});

it('Map load returns the stored origin and legacy image/counter shape without the answer name', async () => {
	const daily = { name: '2Fort', startingPosX: 1920, startingPosY: 1080, hasWon: 12 };
	const catalog = [
		{
			name: '2Fort',
			thumbnail: 'thumb',
			image: 'full',
			gameModes: ['CTF'],
			releaseDate: '2007-10-10'
		}
	];
	const service = new LoadMapGameService({
		repo: { findDaily: async () => daily, saveDaily: vi.fn() },
		catalog,
		choose: () => daily,
		now,
		onSelected: noop
	});
	expect(await service.execute()).toEqual({
		current: { image: { url: 'full', startingPos: { x: 1920, y: 1080 } }, correctGuesses: 12 },
		options: [{ name: '2Fort', thumbnail: 'thumb' }],
		day: '2026-10-18'
	});
});

it.each([undefined, { x: 0.1, y: 0.2, width: 0.3, height: 0.4 }])(
	'Warpaint load uses the crop or its legacy fallback: %j',
	async (crop) => {
		const answer = { ...paint('Answer'), crop };
		const service = new LoadWarpaintGameService({
			repo: { findDaily: async () => ({ name: 'Answer', hasWon: 9 }), saveDaily: vi.fn() },
			catalog: [answer],
			choose: () => ({ name: 'Answer' }),
			now,
			onSelected: noop
		});
		expect(await service.execute()).toEqual({
			current: {
				warpaint: {
					thumbnail: 'Answer.png',
					crop: crop ?? { x: 0.32, y: 0.29, width: 0.18, height: 0.18 }
				},
				numberOfCorrectGuesses: 9
			},
			options: [{ name: 'Answer', thumbnail: 'Answer.png' }],
			day: '2026-10-18'
		});
	}
);
