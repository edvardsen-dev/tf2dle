// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { previousUtcDay, utcDay } from '#lib/common/time.ts';
import { GetYesterdayService } from '#lib/features/games/get-yesterday/service.server.ts';
import { selectCosmetic } from '#lib/features/games/cosmetic/select-answer.server.ts';
import { selectUnusual } from '#lib/features/games/unusual/select-answer.server.ts';
import { selectWeapon } from '#lib/features/games/weapon/select-answer.server.ts';
import { selectWeaponTwo } from '#lib/features/games/weapon-two/select-answer.server.ts';
import { selectMap } from '#lib/features/games/map/select-answer.server.ts';
import { selectWarpaint } from '#lib/features/games/warpaint/select-answer.server.ts';
import { firstItem, weapon, paint, now, noop } from './fixtures';

it.each([
	['2026-01-01T00:01:00Z', '2025-12-31'],
	['2024-03-01T12:00:00Z', '2024-02-29'],
	['2026-10-19T00:10:00+02:00', '2026-10-17']
])('uses the previous UTC day for %s', (date, expected) => {
	expect(previousUtcDay(new Date(date))).toBe(expected);
});

it('re-evaluates the clock on each execution of a registered singleton', async () => {
	let date = new Date('2026-10-18T23:59:59Z');
	const findDaily = vi.fn(async (day: string) => ({ name: day }));
	const choose = vi.fn();
	const service = new GetYesterdayService({
		repo: { findDaily, saveDaily: vi.fn() },
		choose,
		now: () => date,
		onSelected: noop
	});
	expect(await service.execute()).toBe('2026-10-17');
	date = new Date('2026-10-19T00:00:00Z');
	expect(await service.execute()).toBe('2026-10-18');
	expect(choose).not.toHaveBeenCalled();
	expect(utcDay(date)).toBe('2026-10-19');
});

function missingYesterday<Selection extends { name: string }>(choose: () => Selection) {
	const saveDaily = vi.fn(async (_day: string, selection: Selection) => ({
		...selection,
		hasWon: 0
	}));
	const onSelected = vi.fn();
	const service = new GetYesterdayService({
		repo: { findDaily: async () => null, saveDaily },
		choose,
		now,
		onSelected
	});
	return { service, saveDaily, onSelected };
}

it('initializes a missing yesterday with the correct selection metadata for all six modes', async () => {
	const cases = [
		missingYesterday(() =>
			selectCosmetic([{ name: 'Hat', image: 'hat', usedBy: 'Scout' }], firstItem)
		),
		missingYesterday(() =>
			selectUnusual([{ name: 'Effect', image: 'effect', series: 'One', type: '' }], firstItem)
		),
		missingYesterday(() => selectWeapon([weapon('Weapon')], firstItem)),
		missingYesterday(() =>
			selectWeaponTwo([weapon('Single', { attributes: [] }), weapon('Weapon Two')], firstItem)
		),
		missingYesterday(() =>
			selectMap(
				[{ name: 'Map', thumbnail: '', image: '', gameModes: [], releaseDate: '' }],
				firstItem,
				() => 0.5
			)
		),
		missingYesterday(() => selectWarpaint([paint('Paint')], firstItem))
	];
	const expected = [
		{ name: 'Hat', thumbnail: 'hat', usedBy: 'Scout', rotation: 0 },
		{ name: 'Effect', thumbnail: 'effect', series: 'One', rotation: 0 },
		{ name: 'Weapon' },
		{ name: 'Weapon Two' },
		{ name: 'Map', startingPosX: 960, startingPosY: 540 },
		{ name: 'Paint' }
	];
	for (const [index, { service, saveDaily, onSelected }] of cases.entries()) {
		expect(await service.execute()).toBe(expected[index].name);
		expect(saveDaily).toHaveBeenCalledWith('2026-10-17', expected[index]);
		expect(onSelected).toHaveBeenCalledWith(expected[index]);
	}
});
