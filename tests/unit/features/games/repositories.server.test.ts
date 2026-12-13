// @vitest-environment node
import { expect, it, vi } from 'vitest';
import type { PrismaClient } from '#lib/server/generated/prisma/client.ts';
import { createCosmeticRepository } from '#lib/features/games/repositories/cosmetic.prisma.server.ts';
import { createUnusualRepository } from '#lib/features/games/repositories/unusual.prisma.server.ts';
import { createWeaponRepository } from '#lib/features/games/repositories/weapon.prisma.server.ts';
import { createWeaponTwoRepository } from '#lib/features/games/repositories/weapon-two.prisma.server.ts';
import { createMapRepository } from '#lib/features/games/repositories/map.prisma.server.ts';
import { createWarpaintRepository } from '#lib/features/games/repositories/warpaint.prisma.server.ts';

it('Cosmetic adapter matches UTC @db.Date values, fills legacy required fields, and updates duplicate-date wins', async () => {
	const selection = { name: 'Hat', thumbnail: 'image', rotation: 90, usedBy: 'Scout' };
	const row = { id: 1, selectedAt: new Date('2026-10-18'), ...selection, hasWon: 3 };
	const delegate = {
		findFirst: vi.fn(async () => row),
		create: vi.fn(async () => row),
		updateMany: vi.fn()
	};
	const repo = createCosmeticRepository({ dailyCosmetics: delegate } as unknown as Pick<
		PrismaClient,
		'dailyCosmetics'
	>);
	expect(await repo.findDaily('2026-10-18')).toEqual({ ...selection, hasWon: 3 });
	expect(await repo.saveDaily('2026-10-18', selection)).toEqual({ ...selection, hasWon: 3 });
	await repo.incrementWins('2026-10-18');
	const selectedAt = new Date('2026-10-18T00:00:00.000Z');
	expect(delegate.findFirst).toHaveBeenCalledWith({ where: { selectedAt } });
	expect(delegate.create).toHaveBeenCalledWith({ data: { selectedAt, ...selection } });
	expect(delegate.updateMany).toHaveBeenCalledWith({
		where: { selectedAt },
		data: { hasWon: { increment: 1 } }
	});
});

it('Unusual persists the legacy image and series fallback columns', async () => {
	const selection = { name: 'Effect', thumbnail: 'image', rotation: 270, series: 'One' };
	const delegate = {
		findFirst: vi.fn(async () => null),
		create: vi.fn(async () => ({ ...selection, hasWon: 0 }))
	};
	const repo = createUnusualRepository({ dailyUnusuals: delegate } as unknown as Pick<
		PrismaClient,
		'dailyUnusuals'
	>);
	expect(await repo.findDaily('2026-01-01')).toBeNull();
	expect(await repo.saveDaily('2026-01-01', selection)).toEqual({ ...selection, hasWon: 0 });
	expect(delegate.create).toHaveBeenCalledWith({
		data: { selectedAt: new Date('2026-01-01T00:00:00Z'), ...selection }
	});
});

it('Map persists both crop coordinates and projects saved metadata', async () => {
	const selection = { name: 'Map', startingPosX: 1920, startingPosY: 1080 };
	const delegate = { create: vi.fn(async () => ({ ...selection, hasWon: 0, id: 1 })) };
	const repo = createMapRepository({ dailyMaps: delegate } as unknown as Pick<
		PrismaClient,
		'dailyMaps'
	>);
	expect(await repo.saveDaily('2026-10-18', selection)).toEqual({ ...selection, hasWon: 0 });
	expect(delegate.create).toHaveBeenCalledWith({
		data: { selectedAt: new Date('2026-10-18T00:00:00Z'), ...selection }
	});
});

it('Weapon adapters keep independent tables and update all matching legacy daily rows', async () => {
	const weapons = { findFirst: vi.fn(async () => null), updateMany: vi.fn() };
	const two = {
		findFirst: vi.fn(async () => ({ name: 'Second', hasWon: 8, id: 1 })),
		updateMany: vi.fn()
	};
	const weaponRepo = createWeaponRepository({ dailyWeapons: weapons } as unknown as Pick<
		PrismaClient,
		'dailyWeapons'
	>);
	const twoRepo = createWeaponTwoRepository({ dailyWeaponsTwo: two } as unknown as Pick<
		PrismaClient,
		'dailyWeaponsTwo'
	>);
	expect(await weaponRepo.findDaily('2026-10-18')).toBeNull();
	expect(await twoRepo.findDaily('2026-10-18')).toEqual({ name: 'Second', hasWon: 8 });
	await weaponRepo.incrementWins('2026-10-18');
	await twoRepo.incrementWins('2026-10-18');
	for (const delegate of [weapons, two])
		expect(delegate.updateMany).toHaveBeenCalledWith({
			where: { selectedAt: new Date('2026-10-18T00:00:00Z') },
			data: { hasWon: { increment: 1 } }
		});
});

it('Warpaint upserts by the unique UTC date without replacing a concurrent winner or its counter', async () => {
	const existing = { name: 'Concurrent answer', hasWon: 17, id: 1 };
	const delegate = {
		findUnique: vi.fn(async () => existing),
		upsert: vi.fn(async () => existing),
		update: vi.fn()
	};
	const repo = createWarpaintRepository({ dailyWarpaint: delegate } as unknown as Pick<
		PrismaClient,
		'dailyWarpaint'
	>);
	expect(await repo.saveDaily('2026-10-18', { name: 'Our answer' })).toEqual({
		name: 'Concurrent answer',
		hasWon: 17
	});
	const selectedAt = new Date('2026-10-18T00:00:00Z');
	expect(delegate.upsert).toHaveBeenCalledWith({
		where: { selectedAt },
		create: { selectedAt, name: 'Our answer' },
		update: { selectedAt }
	});
	await repo.incrementWins('2026-10-18');
	expect(delegate.update).toHaveBeenCalledWith({
		where: { selectedAt },
		data: { hasWon: { increment: 1 } }
	});
});
