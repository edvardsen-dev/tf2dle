import {
	test,
	expect,
	modes,
	openMode,
	submitGuess,
	progress,
	isCommand,
	isRemote,
	dailyTable
} from './helpers';

for (const fixture of modes) {
	test(`${fixture.mode} accepts a real remote keyboard guess and restores its win`, async ({
		page,
		db,
		today
	}) => {
		await openMode(page, fixture, true);
		await submitGuess(page, fixture.name);
		await expect(page.getByTestId('dialog')).toBeVisible();
		await expect(page.getByTestId('dialog').getByText(fixture.name, { exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Close', exact: true }).click();
		await expect(page.getByTestId('completed-message')).toBeVisible();
		await expect(page.getByTestId('completed-message').getByTestId('share-result')).toBeVisible();
		expect((await progress(page, fixture.storage))[`${fixture.storage}_stats`]).toBe('[1]');
		await expect
			.poll(
				async () =>
					(await dailyTable(db, fixture.mode).findFirst({ where: { selectedAt: today } }))?.hasWon
			)
			.toBe(8);
		await page.getByRole('link', { name: 'logo', exact: true }).click();
		const link = page.locator(`a[href="/game-modes/${fixture.mode}"]`);
		await expect(link).toContainText('Solved in 1');
		await link.click();
		await expect(page.getByTestId('completed-message')).toBeVisible();
		await page.reload();
		await expect(page.getByTestId('completed-message')).toBeVisible();
		await expect(page.getByRole('combobox')).toHaveCount(0);
		expect((await progress(page, fixture.storage))[`${fixture.storage}_stats`]).toBe('[1]');
		expect(
			(await dailyTable(db, fixture.mode).findFirst({ where: { selectedAt: today } }))?.hasWon
		).toBe(8);
	});

	test(`${fixture.mode} blocks duplicate pending guesses and saves a win before visual delay`, async ({
		page,
		db,
		today
	}) => {
		await openMode(page, fixture);
		await page.clock.install();
		await page.clock.pauseAt(new Date());
		let release!: () => void;
		const held = new Promise<void>((resolve) => {
			release = resolve;
		});
		let commands = 0;
		await page.route(
			(url) => url.pathname.startsWith('/_app/remote/'),
			async (route) => {
				if (!isCommand(route.request())) return route.continue();
				commands++;
				await held;
				await route.continue();
			}
		);
		const before = await progress(page, fixture.storage);
		const input = page.getByRole('combobox', { name: 'Enter your guess' });
		await input.fill(fixture.name);
		const sent = page.waitForRequest(isCommand);
		await input.press('Enter');
		await sent;
		try {
			await expect(input).toHaveAttribute('aria-busy', 'true');
			await input.press('Enter');
			await page.clock.runFor(200);
			expect(commands).toBe(1);
			expect(await progress(page, fixture.storage)).toEqual(before);
			expect(
				(await dailyTable(db, fixture.mode).findFirst({ where: { selectedAt: today } }))?.hasWon
			).toBe(7);
		} finally {
			release();
		}
		// Keep the presentation clock paused while the real command completes.
		await expect
			.poll(async () => (await progress(page, fixture.storage))[`${fixture.storage}_stats`])
			.toBe('[1]');
		await expect(page.getByTestId('dialog')).not.toBeVisible();
		await input.press('Enter');
		expect(commands).toBe(1);
		expect(
			JSON.parse((await progress(page, fixture.storage))[`${fixture.storage}_last_event`]).event
		).toBe('won');
		await page.reload();
		await page.clock.resume();
		await expect(page.getByTestId('completed-message')).toBeVisible();
		expect(commands).toBe(1);
		expect((await progress(page, fixture.storage))[`${fixture.storage}_stats`]).toBe('[1]');
	});

	test(`${fixture.mode} preserves progress on transport failure and retries through the real command`, async ({
		page,
		db,
		today
	}) => {
		await openMode(page, fixture);
		const before = await progress(page, fixture.storage);
		await page.route(
			(url) => url.pathname.startsWith('/_app/remote/'),
			(route) => (isCommand(route.request()) ? route.abort('failed') : route.continue())
		);
		const input = page.getByRole('combobox', { name: 'Enter your guess' });
		await input.fill(fixture.name);
		await input.press('Enter');
		await expect(
			page.getByText(/Could not .*your guess|Your guess was not saved/).first()
		).toBeVisible();
		await expect(input).toHaveAttribute('aria-busy', 'false');
		await expect(input).toHaveValue(fixture.name);
		expect(await progress(page, fixture.storage)).toEqual(before);
		expect(
			(await dailyTable(db, fixture.mode).findFirst({ where: { selectedAt: today } }))?.hasWon
		).toBe(7);
		expect(
			await db.dailyGameModeMetrics.findUnique({
				where: { date_gameMode: { date: today, gameMode: fixture.mode } }
			})
		).toBeNull();
		await page.unrouteAll({ behavior: 'wait' });
		await submitGuess(page, fixture.name);
		await expect(page.getByTestId('dialog')).toBeVisible();
		expect((await progress(page, fixture.storage))[`${fixture.storage}_stats`]).toBe('[1]');
	});

	test(`${fixture.mode} recovers from a failed remote load on client navigation`, async ({
		page,
		db
	}) => {
		await page.goto('/');
		await page.route(
			(url) => url.pathname.startsWith('/_app/remote/'),
			(route) => (isRemote(route.request()) ? route.abort('failed') : route.continue())
		);
		await page.locator(`a[href="/game-modes/${fixture.mode}"]`).click();
		await expect(page.getByTestId('refresh')).toBeVisible();
		await expect(page.getByRole('combobox')).toHaveCount(0);
		await page.unrouteAll({ behavior: 'wait' });
		await page.getByTestId('refresh').click();
		await expect(page.getByRole('combobox', { name: 'Enter your guess' })).toBeVisible();
	});

	test(`${fixture.mode} rejects a missing command argument without progress or metrics writes`, async ({
		page,
		db,
		today
	}) => {
		await openMode(page, fixture);
		const before = await progress(page, fixture.storage);
		await page.route(
			(url) => url.pathname.startsWith('/_app/remote/'),
			async (route) => {
				if (!isCommand(route.request())) return route.continue();
				// Keep the actual generated URL and headers. Omit the argument rather than inventing
				// SvelteKit's encoded payload; forward its real validation response to the client.
				const response = await route.fetch({ postData: JSON.stringify({ refreshes: [] }) });
				// SvelteKit 3 answers remote calls with HTTP 200 and puts the real status in the body.
				expect(await response.json()).toMatchObject({ type: 'error', error: { status: 400 } });
				await route.fulfill({ response });
			}
		);
		const input = page.getByRole('combobox', { name: 'Enter your guess' });
		await input.fill(fixture.name);
		await input.press('Enter');
		await expect(
			page.getByText(/Could not .*your guess|Your guess was not saved/).first()
		).toBeVisible();
		await expect(input).toHaveValue(fixture.name);
		expect(await progress(page, fixture.storage)).toEqual(before);
		expect(
			(await dailyTable(db, fixture.mode).findFirst({ where: { selectedAt: today } }))?.hasWon
		).toBe(7);
		expect(
			await db.dailyGameModeMetrics.findUnique({
				where: { date_gameMode: { date: today, gameMode: fixture.mode } }
			})
		).toBeNull();
		await page.unrouteAll({ behavior: 'wait' });
		await submitGuess(page, fixture.name);
		await expect(page.getByTestId('dialog')).toBeVisible();
	});
}

test('Navigation to a missing route renders 404 and Abort returns to the app', async ({ page }) => {
	await page.goto('/migration-test-missing-route');
	await expect(page.getByRole('heading', { name: '404', exact: true })).toBeVisible();
	await expect(page.getByText('Not found', { exact: true })).toBeVisible();
	await page.getByRole('link', { name: 'Abort!', exact: true }).click();
	await expect(page).toHaveURL('/');
	await expect(page.getByRole('heading', { name: 'Game modes', exact: true })).toBeVisible();
});
