// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { GAME_MODE_IDS } from '#lib/features/games/contracts.ts';

const services = vi.hoisted(() => ({
	weapon: { execute: vi.fn(async () => 'Weapon answer') },
	'weapon-2': { execute: vi.fn(async () => 'Weapon Two answer') },
	map: { execute: vi.fn(async () => 'Map answer') },
	cosmetic: { execute: vi.fn(async () => 'Cosmetic answer') },
	unusual: { execute: vi.fn(async () => 'Unusual answer') },
	warpaint: { execute: vi.fn(async () => 'Warpaint answer') }
}));

vi.mock('#lib/features/games/get-yesterday/weapon.dependencies.server.ts', () => ({
	getYesterdayWeaponService: services.weapon
}));
vi.mock('#lib/features/games/get-yesterday/weapon-two.dependencies.server.ts', () => ({
	getYesterdayWeaponTwoService: services['weapon-2']
}));
vi.mock('#lib/features/games/get-yesterday/map.dependencies.server.ts', () => ({
	getYesterdayMapService: services.map
}));
vi.mock('#lib/features/games/get-yesterday/cosmetic.dependencies.server.ts', () => ({
	getYesterdayCosmeticService: services.cosmetic
}));
vi.mock('#lib/features/games/get-yesterday/unusual.dependencies.server.ts', () => ({
	getYesterdayUnusualService: services.unusual
}));
vi.mock('#lib/features/games/get-yesterday/warpaint.dependencies.server.ts', () => ({
	getYesterdayWarpaintService: services.warpaint
}));

import { yesterdayServices } from '#lib/features/games/get-yesterday/registry.server.ts';

it.each(GAME_MODE_IDS)('registers only the focused yesterday service for %s', async (mode) => {
	expect(yesterdayServices[mode]).toBe(services[mode]);
	expect(Object.keys(yesterdayServices[mode])).toEqual(['execute']);
	expect(typeof (await yesterdayServices[mode].execute())).toBe('string');
});

it('has exactly the six public IDs and no legacy storage prefix alias', () => {
	expect(Object.keys(yesterdayServices)).toEqual([...GAME_MODE_IDS]);
	expect(yesterdayServices).not.toHaveProperty('weapon_2');
});
