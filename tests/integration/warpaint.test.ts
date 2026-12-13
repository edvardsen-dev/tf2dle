import type { Page } from '@playwright/test';
import { test, expect, modes, openMode, isCommand, progress } from './helpers';
import { fileURLToPath } from 'node:url';

async function openWarpaint(page: Page) {
	await page.clock.install();
	await page.route('**/warpaints/*.png', (route) =>
		route.fulfill({
			path: fileURLToPath(
				new URL('../../static/images/warpaints/7595369081124629595.png', import.meta.url)
			),
			contentType: 'image/png'
		})
	);
	await openMode(page, modes[5], true);
}

async function submitSearchGuess(page: Page, name: string) {
	await page.clock.runFor(150);
	const input = page.getByRole('combobox', { name: 'Enter your guess' });
	await input.fill(name);
	await input.press('Enter');
	await expect(
		page
			.getByRole('region', { name: 'Guesses', exact: true })
			.getByRole('img', { name, exact: true })
	).toBeVisible();
}

test('Warpaint schedules its hints, replaces search with six choices, and persists a guess-only win', async ({
	page,
	db
}, testInfo) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openWarpaint(page);
	const clue = page.getByRole('img', { name: "Today's warpaint image clue", exact: true });
	const initialView = await clue.getAttribute('viewBox');
	const hints = page.getByRole('region', { name: 'Hints', exact: true });
	await expect(hints.getByRole('heading')).toHaveCount(2);
	await expect(hints.getByText('Unlocks in 4 guesses', { exact: true })).toBeVisible();
	await expect(hints.getByText('Unlocks in 5 guesses', { exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Reveal more', exact: true })).toHaveCount(0);
	await testInfo.attach('warpaint-mobile-initial-clue', {
		body: await page.screenshot({ fullPage: true }),
		contentType: 'image/png'
	});
	const input = page.getByRole('combobox', { name: 'Enter your guess' });
	await input.fill('Bank');
	await expect(
		page
			.getByRole('option')
			.filter({ hasText: 'Bank Rolled' })
			.getByRole('img', { name: 'Bank Rolled' })
	).toBeVisible();
	await input.press('Enter');
	await expect(clue).not.toHaveAttribute('viewBox', initialView!);
	const history = page.getByRole('region', { name: 'Guesses', exact: true });
	await expect(history.getByRole('columnheader')).toHaveText([
		'Image',
		'Name',
		'Collection',
		'Grade'
	]);
	await expect(history.getByRole('img', { name: 'Bank Rolled', exact: true })).toBeVisible();
	const wrongGuess = history.getByRole('row').filter({ hasText: 'Bank Rolled' });
	await expect(wrongGuess).not.toHaveClass(/bg-incorrect/);
	await expect(wrongGuess.locator('.bg-incorrect')).toHaveCount(3);
	await expect(wrongGuess.getByRole('img').locator('..')).not.toHaveClass(
		/bg-incorrect|bg-correct/
	);
	await expect(wrongGuess.locator('svg, button')).toHaveCount(0);
	await expect(hints.getByText('Unlocks in 3 guesses', { exact: true })).toBeVisible();
	await submitSearchGuess(page, 'Bamboo Brushed');
	const sameCollection = history.getByRole('row').filter({ hasText: 'Bamboo Brushed' });
	await expect(sameCollection.getByRole('cell').nth(1)).toHaveClass(/bg-incorrect/);
	await expect(sameCollection.getByRole('cell').nth(2)).toHaveClass(/bg-correct/);
	await expect(sameCollection.getByRole('cell').nth(2)).toContainText('Jungle Jackpot Collection');
	await expect(sameCollection.getByRole('cell').nth(3)).toHaveClass(/bg-correct/);
	await submitSearchGuess(page, 'Bloom Buffed');
	const sameGrade = history.getByRole('row').filter({ hasText: 'Bloom Buffed' });
	await expect(sameGrade.getByRole('cell').nth(2)).toHaveClass(/bg-incorrect/);
	await expect(sameGrade.getByRole('cell').nth(3)).toHaveClass(/bg-correct/);
	await expect(sameGrade.getByRole('cell').nth(3)).toContainText('Mercenary');
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	const comparisons = history.getByRole('region', { name: 'Warpaint guess comparisons' });
	await comparisons.focus();
	await comparisons.press('ArrowRight');
	await page.clock.runFor(250);
	await expect.poll(() => comparisons.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
	await expect(clue).toHaveAttribute('viewBox', '0 0 1 1');
	await expect(input).toBeVisible();
	await submitSearchGuess(page, 'Bonk Varnished');
	const shortlist = hints.getByRole('region', { name: 'Name shortlist', exact: true });
	await expect(shortlist.getByRole('button')).toHaveCount(6);
	await expect(input).toHaveCount(0);
	await expect(
		shortlist.getByRole('button').and(page.locator('button:enabled')).first()
	).toBeFocused();
	const originalChoices = await shortlist.getByRole('button').allTextContents();
	await expect(hints.getByText('Shortlist unlocked', { exact: true })).toBeVisible();
	await expect(
		hints.getByRole('heading', { name: 'Six choices', exact: true }).locator('..')
	).toHaveClass(/bg-primary\/10/);
	await expect(hints.getByText('Unlocks in 1 guess', { exact: true })).toBeVisible();
	await page.reload();
	await expect(shortlist.getByRole('button')).toHaveCount(6);
	expect(await shortlist.getByRole('button').allTextContents()).toEqual(originalChoices);
	await expect(input).toHaveCount(0);
	const fifthChoice = shortlist
		.getByRole('button')
		.filter({ hasNotText: 'Anodized Aloha' })
		.and(page.locator('button:enabled'))
		.first();
	const fifthName = (await fifthChoice.innerText()).trim();
	await fifthChoice.click();
	await expect(hints.getByText('Jungle Jackpot Collection', { exact: true })).toBeVisible();
	await expect(
		hints.getByRole('heading', { name: 'Collection hint', exact: true }).locator('..')
	).toHaveClass(/bg-primary\/10/);
	await expect(shortlist.getByRole('button').filter({ hasText: fifthName })).toBeDisabled();
	await expect(input).toHaveCount(0);
	await page.clock.runFor(2100);
	await testInfo.attach('warpaint-mobile-final-hints', {
		body: await page.screenshot({ fullPage: true }),
		contentType: 'image/png'
	});
	await page.setViewportSize({ width: 1280, height: 900 });
	await testInfo.attach('warpaint-desktop-final-hints', {
		body: await page.screenshot({ fullPage: true }),
		contentType: 'image/png'
	});
	await page.evaluate(() => {
		const revealOrder: string[] = [];
		document.addEventListener(
			'introstart',
			(event) => {
				if (!(event.target instanceof Element)) return;
				const cell = event.target.closest('td');
				if (cell?.closest('tr')?.querySelector('img')?.alt !== 'Anodized Aloha') return;
				revealOrder.push(['Image', 'Name', 'Collection', 'Grade'][cell.cellIndex]);
				document.documentElement.dataset.warpaintRevealOrder = JSON.stringify(revealOrder);
			},
			true
		);
	});
	await page.clock.pauseAt(await page.evaluate(() => new Date(Date.now() + 1000)));
	const correctResponse = page.waitForResponse((response) => isCommand(response.request()));
	await shortlist.getByRole('button', { name: 'Anodized Aloha', exact: true }).click();
	await correctResponse;
	await page.clock.runFor(16);
	const winningRow = history.getByRole('row').filter({ hasText: 'Anodized Aloha' });
	const gradeCell = winningRow.getByRole('cell').nth(3);
	// Svelte uses native Web Animations, which run independently of Playwright's JS clock.
	await expect(page.locator('html')).toHaveAttribute(
		'data-warpaint-reveal-order',
		JSON.stringify(['Image', 'Name', 'Collection', 'Grade'])
	);
	await expect(gradeCell).toHaveCSS('opacity', '1');
	await page.clock.runFor(1900);
	await expect(page.getByTestId('dialog')).not.toBeVisible();
	await page.clock.runFor(200);
	await expect(page.getByTestId('dialog')).toBeVisible();
	await page.clock.resume();
	await page.getByRole('button', { name: 'Close', exact: true }).click();
	await page.clock.runFor(250);
	await expect(page.getByTestId('dialog')).not.toBeVisible();
	await expect(page.getByText('Solved in 6 guesses', { exact: true })).toBeVisible();
	await expect(
		history.getByRole('row').filter({ hasText: 'Anodized Aloha' }).locator('.bg-correct')
	).toHaveCount(3);
	await expect(page.getByRole('link', { name: 'View on the TF2 Wiki' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Open stats' }).click();
	await expect(page.getByText('Avg guesses', { exact: true })).toBeVisible();
	await expect(page.getByTestId('statsDialog').getByText('6.0', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Close', exact: true }).click();
	const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('warpaint_guesses')!));
	expect(stored).toHaveLength(6);
	expect(stored[0]).toMatchObject({ name: 'Anodized Aloha', correct: true });
	const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('warpaint_stats')!));
	expect(stats).toHaveLength(6);
	expect(stats[5]).toBe(1);
	expect(stats.reduce((total: number, count: number | null) => total + (count ?? 0), 0)).toBe(1);
	await page.reload();
	await expect(page.getByText('Solved in 6 guesses', { exact: true })).toBeVisible();
	await expect(page.getByRole('combobox')).toHaveCount(0);
});

test('Reduced motion shows all warpaint feedback immediately without delaying victory', async ({
	page,
	db
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await openWarpaint(page);
	await page.clock.pauseAt(await page.evaluate(() => new Date(Date.now() + 1000)));
	const input = page.getByRole('combobox', { name: 'Enter your guess' });
	await input.fill('Anodized Aloha');
	await page.clock.runFor(16);
	const correctResponse = page.waitForResponse((response) => isCommand(response.request()));
	await input.press('Enter');
	await correctResponse;
	await page.clock.runFor(50);
	const row = page.locator('table[aria-label="Warpaint guesses"] tbody tr').first();
	await expect(row.locator('img')).toHaveCSS('opacity', '1');
	for (const cell of await row.locator('td').all()) {
		await expect(cell).toHaveCSS('opacity', '1');
	}
	await expect(page.getByTestId('dialog')).toBeVisible();
});

test('A failed warpaint guess preserves the input and does not advance the clue', async ({
	page,
	db
}) => {
	await openWarpaint(page);
	const before = await progress(page, 'warpaint');
	await page.route(
		(url) => url.pathname.startsWith('/_app/remote/'),
		(route) => (isCommand(route.request()) ? route.abort('failed') : route.continue())
	);
	const input = page.getByRole('combobox', { name: 'Enter your guess' });
	await input.fill('Bank');
	await input.press('Enter');
	await expect(
		page.getByRole('alert').filter({ hasText: /Could not .*your guess|Your guess was not saved/ })
	).toBeVisible();
	await expect(input).toHaveValue('Bank');
	await expect(
		page
			.getByRole('region', { name: 'Hints', exact: true })
			.getByText('Unlocks in 4 guesses', { exact: true })
	).toBeVisible();
	expect(await progress(page, 'warpaint')).toEqual(before);
});

test('A failed warpaint clue image has a retry action', async ({ page, db }) => {
	await openWarpaint(page);
	await page.route('**/warpaints/*.png', (route) => route.abort());
	await page.reload();
	await expect(page.getByText('The warpaint image could not load.', { exact: true })).toBeVisible();
	await page.route('**/warpaints/*.png', (route) =>
		route.fulfill({
			path: fileURLToPath(
				new URL('../../static/images/warpaints/7595369081124629595.png', import.meta.url)
			),
			contentType: 'image/png'
		})
	);
	await page.getByRole('button', { name: 'Retry image', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Retry image', exact: true })).toHaveCount(0);
	await expect(page.getByText('Loading warpaint clue', { exact: true })).toHaveCount(0);
});
