import { test, expect, isRemote } from './helpers';

test('Runtime origin rejects cross-origin forms and uses the proxy host', async ({
	request,
	baseURL
}) => {
	const sameOrigin = await request.post('/admin/login', {
		headers: {
			origin: baseURL!,
			host: 'attacker.example',
			'x-forwarded-proto': 'http',
			'x-forwarded-host': new URL(baseURL!).host,
			'x-forwarded-port': '9999'
		},
		form: { password: 'wrong-migration-password' }
	});
	expect(sameOrigin.status()).toBe(400);

	const crossOrigin = await request.post('/admin/login', {
		headers: { origin: 'https://attacker.example' },
		form: { password: 'migration-test-password' }
	});
	expect(crossOrigin.status()).toBe(403);
	expect((await request.get('/admin/logs', { maxRedirects: 0 })).status()).toBe(303);
});

test('One build accepts different public HTTPS origins supplied at runtime', async ({
	request
}) => {
	for (const origin of ['https://tf2dle.example', 'https://preview.tf2dle.example:8443']) {
		const headers = {
			origin,
			'x-forwarded-proto': 'https',
			'x-forwarded-host': new URL(origin).host
		};
		const sameOrigin = await request.post('/admin/login', {
			headers,
			form: { password: 'wrong-migration-password' }
		});
		expect(sameOrigin.status()).toBe(400);

		const crossOrigin = await request.post('/admin/login', {
			headers: { ...headers, origin: 'https://attacker.example' },
			form: { password: 'migration-test-password' }
		});
		expect(crossOrigin.status()).toBe(403);
	}
});

test('Admin rejects wrong passwords and protects logs across login, reload, and logout', async ({
	page,
	baseURL,
	db
}) => {
	const legacyCookie = {
		name: 'tf2dle_admin',
		value: 'legacy-session',
		domain: new URL(baseURL!).hostname,
		path: '/admin',
		httpOnly: true,
		secure: true,
		sameSite: 'Strict' as const
	};
	await page.context().addCookies([legacyCookie]);
	const redirect = await page.request.get('/admin/logs', { maxRedirects: 0 });
	expect(redirect.status()).toBe(303);
	expect(redirect.headers().location).toBe('/admin/login');
	await page.goto('/admin/logs');
	await expect(page).toHaveURL('/admin/login');

	await page.getByLabel('Password', { exact: true }).fill('wrong-migration-password');
	await page.getByRole('button', { name: 'Open dashboard' }).click();
	await expect(page.getByText('Invalid password', { exact: true })).toBeVisible();
	await expect(page).toHaveURL('/admin/login');

	await page.getByLabel('Password', { exact: true }).fill('migration-test-password');
	await page.getByRole('button', { name: 'Open dashboard' }).click();
	await expect(page).toHaveURL('/admin');
	await expect(page.getByRole('navigation', { name: 'Admin navigation' })).toBeVisible();
	const sessions = (await page.context().cookies()).filter(
		(cookie) => cookie.name === 'tf2dle_admin'
	);
	expect(sessions).toHaveLength(1);
	const session = sessions[0];
	expect(session).toMatchObject({
		path: '/',
		httpOnly: true,
		secure: true,
		sameSite: 'Strict'
	});

	await page.reload();
	await expect(page).toHaveURL('/admin');
	await expect(page.getByRole('button', { name: 'Logout', exact: true })).toBeVisible();
	const logsResponse = page.waitForResponse((response) => isRemote(response.request()));
	await page.getByRole('link', { name: 'Logs', exact: true }).click();
	const logs = await logsResponse;
	expect(logs.ok()).toBe(true);
	await expect(page.getByRole('heading', { name: 'Operational logs' })).toBeVisible();
	// Discover the query URL through the UI so SvelteKit owns its encoding and function ID.
	const logsUrl = logs.url();

	// Also remove the legacy path variant if both cookies are present at logout.
	await page.context().addCookies([{ ...legacyCookie, value: session.value }]);
	await page.getByRole('button', { name: 'Logout', exact: true }).click();
	await expect(page).toHaveURL('/admin/login');
	expect((await page.context().cookies()).some((cookie) => cookie.name === 'tf2dle_admin')).toBe(
		false
	);
	for (const accept of ['text/html', '*/*', 'application/json']) {
		const denied = await page.request.get(logsUrl, { headers: { Accept: accept } });
		// SvelteKit 3 answers remote calls with HTTP 200 and sends redirects in the body.
		expect(denied.headers()['content-type']).toContain('application/json');
		const body = await denied.json();
		expect(body.type).toBe('result');
		expect(body.data).toContain('redirect');
		expect(body.data).toContain('/admin/login');
		expect(body.data).not.toContain('items');
	}
	await page.goto('/admin/logs');
	await expect(page).toHaveURL('/admin/login');
});

for (const viewport of [
	{ width: 1440, height: 900 },
	{ width: 390, height: 844 }
]) {
	test(`Logs paginate with document scrolling and retry at ${viewport.width}px`, async ({
		page,
		db
	}) => {
		await page.setViewportSize(viewport);
		await page.goto('/admin/login');
		await page.getByLabel('Password', { exact: true }).fill('migration-test-password');
		await page.getByRole('button', { name: 'Open dashboard' }).click();
		await expect(page).toHaveURL('/admin');

		await db.logs.deleteMany();
		await db.logs.createMany({
			data: Array.from({ length: 65 }, (_, index) => ({
				createdAt: new Date('2026-10-16T12:00:00.000Z'),
				event: 'integration-test',
				message: `Log entry ${index + 1}`
			}))
		});
		const urls: string[] = [];
		let failed = false;
		await page.route(
			(url) => url.pathname.startsWith('/_app/remote/'),
			async (route) => {
				urls.push(route.request().url());
				if (urls.length === 2 && !failed) {
					failed = true;
					await route.abort('failed');
					return;
				}
				await route.continue();
			}
		);

		await page.getByRole('link', { name: 'Logs', exact: true }).click();
		await expect(page.getByRole('heading', { name: 'Operational logs' })).toBeVisible();
		await expect(page.getByRole('article')).toHaveCount(30);
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
			true
		);

		await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
		const retry = page.getByRole('button', { name: 'Could not load logs. Retry' });
		await expect(retry).toBeVisible();
		await expect(page.getByRole('article')).toHaveCount(30);
		expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
		await retry.click();
		await expect(page.getByRole('article')).toHaveCount(60);

		await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
		await expect(page.getByRole('article')).toHaveCount(65);
		await expect(page.getByText('End of log list', { exact: true })).toBeVisible();
		expect(urls).toHaveLength(4);
		expect(urls[1]).toBe(urls[2]);
		expect(new Set(urls).size).toBe(3);
		await expect(page.getByRole('article').first()).toContainText('Log entry 65');
		await expect(page.getByRole('article').last()).toContainText('Log entry 1');
		expect(new Set(await page.getByRole('article').allTextContents()).size).toBe(65);
	});
}
