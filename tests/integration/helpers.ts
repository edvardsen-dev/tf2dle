import { test as base, expect, type Page, type Request } from '@playwright/test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '#lib/server/generated/prisma/client.ts';

export const modes = [
	{
		mode: 'weapon',
		storage: 'weapon',
		title: 'Weapon',
		name: 'Scattergun',
		wrong: 'Shortstop',
		yesterday: 'Rocket Launcher'
	},
	{
		mode: 'weapon-2',
		storage: 'weapon_2',
		title: 'Weapon 2',
		name: 'Shortstop',
		wrong: 'Scattergun',
		yesterday: 'Force-A-Nature'
	},
	{
		mode: 'map',
		storage: 'map',
		title: 'Map',
		name: 'Badlands (Control Point)',
		wrong: 'Dustbowl',
		yesterday: 'Dustbowl'
	},
	{
		mode: 'cosmetic',
		storage: 'cosmetic',
		title: 'Cosmetic',
		name: 'Team Captain',
		wrong: "Tyrant's Helm",
		yesterday: "Tyrant's Helm"
	},
	{
		mode: 'unusual',
		storage: 'unusual',
		title: 'Unusual',
		name: 'Burning Flames',
		wrong: 'Scorching Flames',
		yesterday: 'Scorching Flames'
	},
	{
		mode: 'warpaint',
		storage: 'warpaint',
		title: 'Warpaint',
		name: 'Anodized Aloha',
		wrong: 'Bank Rolled',
		yesterday: 'Bank Rolled'
	}
] as const;
export type Mode = (typeof modes)[number];

export function createTestDatabase() {
	const connectionString = process.env.DATABASE_URL;
	if (!connectionString) throw new Error('Set DATABASE_URL to the disposable integration database');
	const url = new URL(connectionString);
	if (
		!['postgres:', 'postgresql:'].includes(url.protocol) ||
		url.username !== 'tf2dle_test' ||
		url.pathname !== '/tf2dle_migration_test' ||
		!['localhost', '127.0.0.1'].includes(url.hostname) ||
		!['5432', '55432'].includes(url.port)
	)
		throw new Error('Refusing to seed a database outside the dedicated local/CI test database');
	return new PrismaClient({
		adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 10_000 })
	});
}

export function dailyTable(db: PrismaClient, mode: Mode['mode']) {
	return {
		findFirst: (args: { where: { selectedAt: Date } }) => {
			switch (mode) {
				case 'weapon':
					return db.dailyWeapons.findFirst(args);
				case 'weapon-2':
					return db.dailyWeaponsTwo.findFirst(args);
				case 'map':
					return db.dailyMaps.findFirst(args);
				case 'cosmetic':
					return db.dailyCosmetics.findFirst(args);
				case 'unusual':
					return db.dailyUnusuals.findFirst(args);
				case 'warpaint':
					return db.dailyWarpaint.findFirst(args);
			}
		}
	};
}

async function seed(db: PrismaClient, today: Date) {
	const yesterday = new Date(today.getTime() - 86400000);
	const dates = { selectedAt: { in: [today, yesterday] } };
	await db.$transaction([
		db.dailyWeapons.deleteMany({ where: dates }),
		db.dailyWeaponsTwo.deleteMany({ where: dates }),
		db.dailyMaps.deleteMany({ where: dates }),
		db.dailyCosmetics.deleteMany({ where: dates }),
		db.dailyUnusuals.deleteMany({ where: dates }),
		db.dailyWarpaint.deleteMany({ where: dates }),
		db.dailyGameModeMetrics.deleteMany({ where: { date: { in: [today, yesterday] } } }),
		db.adminSettings.upsert({
			where: { id: 1 },
			create: { id: 1, metricsLoggingEnabled: true },
			update: { metricsLoggingEnabled: true }
		})
	]);
	for (const [index, day] of [today, yesterday].entries()) {
		// PostgreSQL must truncate non-midnight timestamps to @db.Date and match server lookups.
		const selectedAt = new Date(day.getTime() + 15 * 3600000 + 12345);
		const common = { selectedAt, hasWon: index === 0 ? 7 : 11 };
		const name = (mode: Mode['mode']) => {
			const fixture = modes.find((item) => item.mode === mode)!;
			return index === 0 ? fixture.name : fixture.yesterday;
		};
		await db.$transaction([
			db.dailyWeapons.create({ data: { ...common, name: name('weapon') } }),
			db.dailyWeaponsTwo.create({ data: { ...common, name: name('weapon-2') } }),
			db.dailyMaps.create({
				data: { ...common, name: name('map'), startingPosX: 50, startingPosY: 50 }
			}),
			db.dailyCosmetics.create({
				data: {
					...common,
					name: name('cosmetic'),
					thumbnail: 'legacy-cosmetic',
					rotation: 90,
					usedBy: 'Soldier'
				}
			}),
			db.dailyUnusuals.create({
				data: {
					...common,
					name: name('unusual'),
					thumbnail: 'legacy-unusual',
					rotation: 180,
					series: 'Original'
				}
			}),
			db.dailyWarpaint.create({ data: { ...common, name: name('warpaint') } })
		]);
	}
}

export const test = base.extend<{ db: PrismaClient; today: Date }>({
	today: async ({}, use) => {
		await use(new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`));
	},
	db: async ({ today }, use) => {
		const db = createTestDatabase();
		try {
			await seed(db, today);
			await use(db);
		} finally {
			await db.$disconnect();
		}
	}
});

// Match the framework transport only. SvelteKit generates the function ID and encodes its body.
export const isRemote = (request: Request) =>
	new URL(request.url()).pathname.startsWith('/_app/remote/');
export const isCommand = (request: Request) => isRemote(request) && request.method() === 'POST';

export async function openMode(page: Page, fixture: Mode, navigation = false) {
	if (navigation) {
		await page.goto('/');
		await page.locator(`a[href="/game-modes/${fixture.mode}"]`).click();
	} else {
		await page.goto(`/game-modes/${fixture.mode}`);
	}
	await expect(page.getByRole('heading', { name: fixture.title, exact: true })).toBeVisible();
	await expect(page.getByRole('combobox', { name: 'Enter your guess' })).toBeVisible();
}

export async function submitGuess(page: Page, name: string) {
	const input = page.getByRole('combobox', { name: 'Enter your guess' });
	await input.fill(name);
	// Match the option's visible text: its accessible name also includes the image's alt text.
	const option = page.getByRole('option').filter({ has: page.getByText(name, { exact: true }) });
	await expect(option).toHaveAttribute('aria-selected', 'true');
	await expect(option.getByRole('button')).toBeEnabled();
	const response = page.waitForResponse((response) => isCommand(response.request()));
	await input.press('Enter');
	const result = await response;
	expect(result.ok()).toBe(true);
	return result;
}

export async function progress(page: Page, prefix: string) {
	return page.evaluate(
		(prefix) =>
			Object.fromEntries(
				Object.entries(localStorage).filter(([key]) => key.startsWith(`${prefix}_`))
			),
		prefix
	);
}

export { expect };
