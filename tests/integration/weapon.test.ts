import { test, expect, modes, openMode, submitGuess, progress } from './helpers';

const weapon = modes[0];

test('Production image URLs use the build-time CDN', async ({ page, db }) => {
	await openMode(page, weapon);
	await page.getByTestId('input').fill('scattergun');
	const image = page.getByTestId('dropdown').getByAltText('Scattergun');
	await expect(image).toBeVisible();
	const base =
		process.env.PUBLIC_CDN_URL ||
		'https://cdn.jsdelivr.net/gh/edvardsen-dev/tf2dle@main/static/images';
	expect(await image.getAttribute('src')).toBe(`${base}/weapons/thumbnails/Scattergun.png`);
});

test('Weapon page is accessible and displays the seeded community count', async ({ page, db }) => {
	await openMode(page, weapon, true);
	await expect(page).toHaveURL('/game-modes/weapon');
	await expect(page.getByTestId('number-of-correct-guesses')).toContainText('7');
});

test('Weapon comparison guesses persist across navigation', async ({ page, db }) => {
	await openMode(page, weapon);
	await submitGuess(page, 'Shortstop');
	await expect(page.getByAltText('Shortstop', { exact: true })).toBeVisible();
	await page.goto('/');
	await page.locator('a[href="/game-modes/weapon"]').click();
	await expect(page.getByAltText('Shortstop', { exact: true })).toBeVisible();
	expect(JSON.parse((await progress(page, 'weapon')).weapon_guesses)).toHaveLength(1);
});

test('Stats are empty on first visit', async ({ page, db }) => {
	await openMode(page, weapon);
	await page.getByTestId('openStatsDialog').click();
	await expect(page.getByTestId('statsDialog')).toBeVisible();
	await expect(page.getByTestId('noStatsMessage')).toBeVisible();
});

test('Stats are saved and displayed after two real guesses', async ({ page, db }) => {
	await openMode(page, weapon);
	await submitGuess(page, 'Shortstop');
	await expect
		.poll(async () => JSON.parse((await progress(page, 'weapon')).weapon_guesses).length)
		.toBe(1);
	await submitGuess(page, 'Scattergun');
	await expect(page.getByTestId('dialog')).toBeVisible();
	await page.getByRole('button', { name: 'Close', exact: true }).click();
	await page.getByTestId('openStatsDialog').click();
	await expect(page.getByTestId('statsDialog')).toBeVisible();
	await expect(page.locator('[data-pw="statsGraph"]')).toHaveCount(2);
	expect((await progress(page, 'weapon')).weapon_stats).toBe('[null,1]');
});

test("Yesterday's won snapshot resets guesses but preserves streak and sparse statistics", async ({
	page,
	db,
	today
}) => {
	const yesterday = new Date(today.getTime() - 86400000).toISOString();
	await page.addInitScript(
		({ yesterday }) => {
			localStorage.setItem(
				'weapon_guesses',
				JSON.stringify([{ name: 'Rocket Launcher', correct: true, guessedAt: yesterday }])
			);
			localStorage.setItem('weapon_last_event', JSON.stringify({ event: 'won', date: yesterday }));
			localStorage.setItem('weapon_streak', '3');
			localStorage.setItem('weapon_stats', '[null,2,null,1]');
		},
		{ yesterday }
	);
	await openMode(page, weapon);
	const snapshot = await progress(page, 'weapon');
	expect(snapshot.weapon_streak).toBe('3');
	expect(snapshot.weapon_stats).toBe('[null,2,null,1]');
	await expect(page.getByTestId('completed-message')).toHaveCount(0);
	await expect(page.getByAltText('Rocket Launcher', { exact: true })).toHaveCount(0);
	await submitGuess(page, 'Scattergun');
	await expect(page.getByTestId('dialog')).toBeVisible();
	const accepted = await progress(page, 'weapon');
	expect(accepted.weapon_streak).toBe('4');
	expect(accepted.weapon_stats).toBe('[1,2,null,1]');
	expect(JSON.parse(accepted.weapon_guesses)).toHaveLength(1);
});

test('Legacy Weapon 2 guesses without timestamps restore clues and a completed game once', async ({
	page,
	db,
	today
}) => {
	await page.addInitScript(
		({ date }) => {
			if (sessionStorage.getItem('legacy-snapshot-installed')) return;
			sessionStorage.setItem('legacy-snapshot-installed', 'true');
			localStorage.setItem(
				'weapon_2_guesses',
				JSON.stringify([{ name: 'Shortstop', correct: true }])
			);
			localStorage.setItem('weapon_2_last_event', JSON.stringify({ event: 'won', date }));
			localStorage.setItem('weapon_2_streak', '4');
			localStorage.setItem('weapon_2_stats', '[null,2,null,1]');
			localStorage.setItem(
				'weapon_2_clues',
				JSON.stringify([{ text: 'When weapon is active:', variant: 'neutral' }])
			);
			localStorage.setItem('weapon_2_correct_weapon', JSON.stringify('Shortstop'));
		},
		{ date: new Date(today.getTime() + 3600000).toISOString() }
	);
	await page.goto('/game-modes/weapon-2');
	await expect(page.getByTestId('completed-message')).toBeVisible();
	await expect(page.getByRole('combobox')).toHaveCount(0);
	const before = await progress(page, 'weapon_2');
	expect(before.weapon_2_stats).toBe('[null,2,null,1]');
	expect(before.weapon_2_streak).toBe('4');
	await page.reload();
	await expect(page.getByTestId('completed-message')).toBeVisible();
	expect(await progress(page, 'weapon_2')).toEqual(before);
	expect((await db.dailyWeaponsTwo.findFirst({ where: { selectedAt: today } }))?.hasWon).toBe(7);
});
