import { test, expect, modes, dailyTable, openMode, submitGuess } from './helpers';

for (const fixture of modes) {
	test(`${fixture.mode} remote roundtrips reuse SQL dates and persist compound-key metrics`, async ({
		page,
		db,
		today
	}) => {
		const yesterday = new Date(today.getTime() - 86400000);
		const key = { date_gameMode: { date: today, gameMode: fixture.mode } };
		await db.dailyGameModeMetrics.create({
			data: {
				date: yesterday,
				gameMode: fixture.mode,
				starts: 3,
				guesses: 8,
				wins: 2,
				totalGuessesToWin: 6
			}
		});
		const table = dailyTable(db, fixture.mode);
		const selected = await table.findFirst({ where: { selectedAt: today } });
		const previous = await table.findFirst({ where: { selectedAt: yesterday } });
		expect(selected).toMatchObject({ name: fixture.name, selectedAt: today, hasWon: 7 });
		expect(previous).toMatchObject({ name: fixture.yesterday, selectedAt: yesterday, hasWon: 11 });
		await openMode(page, fixture);
		await page.reload();
		await expect(page.getByRole('combobox')).toBeVisible();
		await expect(page.getByText(fixture.yesterday, { exact: true }).first()).toBeVisible();
		expect(await table.findFirst({ where: { selectedAt: today } })).toEqual(selected);
		await submitGuess(page, fixture.wrong);
		await expect
			.poll(async () => (await db.dailyGameModeMetrics.findUnique({ where: key }))?.guesses)
			.toBe(1);
		expect(await db.dailyGameModeMetrics.findUnique({ where: key })).toMatchObject({
			starts: 1,
			guesses: 1,
			wins: 0,
			totalGuessesToWin: 0
		});
		expect(await table.findFirst({ where: { selectedAt: today } })).toEqual(selected);
		await submitGuess(page, fixture.name);
		await expect(page.getByTestId('dialog')).toBeVisible();
		expect(await table.findFirst({ where: { selectedAt: today } })).toEqual({
			...selected,
			hasWon: 8
		});
		expect(await db.dailyGameModeMetrics.findUnique({ where: key })).toMatchObject({
			starts: 1,
			guesses: 2,
			wins: 1,
			totalGuessesToWin: 2
		});
		expect(
			await db.dailyGameModeMetrics.count({ where: { date: today, gameMode: fixture.mode } })
		).toBe(1);
		expect(await table.findFirst({ where: { selectedAt: yesterday } })).toEqual(previous);
		expect(
			await db.dailyGameModeMetrics.findUnique({
				where: { date_gameMode: { date: yesterday, gameMode: fixture.mode } }
			})
		).toMatchObject({ starts: 3, guesses: 8, wins: 2, totalGuessesToWin: 6 });
	});

	test(`${fixture.mode} still persists wins when metrics are disabled`, async ({
		page,
		db,
		today
	}) => {
		await db.adminSettings.update({ where: { id: 1 }, data: { metricsLoggingEnabled: false } });
		try {
			await openMode(page, fixture);
			await submitGuess(page, fixture.name);
			await expect(page.getByTestId('dialog')).toBeVisible();
			expect(
				(await dailyTable(db, fixture.mode).findFirst({ where: { selectedAt: today } }))?.hasWon
			).toBe(8);
			expect(
				await db.dailyGameModeMetrics.findUnique({
					where: { date_gameMode: { date: today, gameMode: fixture.mode } }
				})
			).toBeNull();
		} finally {
			await db.adminSettings.update({ where: { id: 1 }, data: { metricsLoggingEnabled: true } });
		}
	});
}

test('Concurrent remote-backed first visits share one daily warpaint selection', async ({
	browser,
	baseURL,
	db,
	today
}) => {
	await db.dailyWarpaint.deleteMany({ where: { selectedAt: today } });
	const contexts = await Promise.all(
		Array.from({ length: 8 }, () =>
			browser.newContext({
				baseURL,
				extraHTTPHeaders: {
					'x-forwarded-proto': 'http',
					'x-forwarded-host': new URL(baseURL!).host
				}
			})
		)
	);
	try {
		const clues = await Promise.all(
			contexts.map(async (context) => {
				const page = await context.newPage();
				await openMode(page, modes[5], true);
				return page
					.getByRole('img', { name: "Today's warpaint image clue", exact: true })
					.innerHTML();
			})
		);
		expect(new Set(clues).size).toBe(1);
		expect(await db.dailyWarpaint.count({ where: { selectedAt: today } })).toBe(1);
		await expect(
			db.dailyWarpaint.create({ data: { selectedAt: today, name: 'Bank Rolled' } })
		).rejects.toMatchObject({ code: 'P2002' });
	} finally {
		await Promise.all(contexts.map((context) => context.close()));
	}
});

test('Legacy duplicate Weapon dates retain update-many win behavior', async ({
	page,
	db,
	today
}) => {
	await db.dailyWeapons.create({ data: { selectedAt: today, name: 'Scattergun', hasWon: 2 } });
	await openMode(page, modes[0]);
	await submitGuess(page, 'Scattergun');
	await expect(page.getByTestId('dialog')).toBeVisible();
	const rows = await db.dailyWeapons.findMany({
		where: { selectedAt: today },
		orderBy: { id: 'asc' }
	});
	expect(rows.map(({ hasWon }) => hasWon)).toEqual([8, 3]);
});

test('Page views reuse the date/path key and stop updating metrics when disabled', async ({
	request,
	db,
	today
}) => {
	const path = '/patch-notes';
	const yesterday = new Date(today.getTime() - 86400000);
	await db.dailyPageMetrics.deleteMany({ where: { date: { in: [today, yesterday] }, path } });
	await db.dailyPageMetrics.create({ data: { date: yesterday, path, views: 9 } });
	const key = { date_path: { date: today, path } };
	try {
		expect((await request.get(path)).status()).toBe(200);
		const first = await db.dailyPageMetrics.findUnique({ where: key });
		expect(first).toMatchObject({ views: 1 });
		expect((await request.get(path)).status()).toBe(200);
		const second = await db.dailyPageMetrics.findUnique({ where: key });
		expect(second).toEqual({ ...first, views: 2 });
		await db.adminSettings.update({ where: { id: 1 }, data: { metricsLoggingEnabled: false } });
		expect((await request.get(path)).status()).toBe(200);
		expect(await db.dailyPageMetrics.findUnique({ where: key })).toEqual(second);
		await db.dailyPageMetrics.delete({ where: key });
		expect((await request.get(path)).status()).toBe(200);
		expect(await db.dailyPageMetrics.findUnique({ where: key })).toBeNull();
		expect(
			await db.dailyPageMetrics.findUnique({ where: { date_path: { date: yesterday, path } } })
		).toMatchObject({ views: 9 });
	} finally {
		await db.adminSettings.update({ where: { id: 1 }, data: { metricsLoggingEnabled: true } });
		await db.dailyPageMetrics.deleteMany({ where: { date: { in: [today, yesterday] }, path } });
	}
});
