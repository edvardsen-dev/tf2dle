// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../../../src/lib/features/games/', import.meta.url));

it('server services depend only on contracts, pure rules, and consumer-owned interfaces', () => {
	const services = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((file) =>
		/(?:^|\/)service\.server\.ts$|-service\.server\.ts$/.test(file)
	);
	expect(services.length).toBe(9);
	for (const file of services) {
		const source = readFileSync(`${root}${file}`, 'utf8');
		expect(source, file).not.toMatch(/from ['"](?:\$app\/|@sveltejs\/|@prisma\/|\$env\/|node:)/);
		expect(source, file).not.toMatch(
			/from ['"][^'"]*(?:dependencies\.server|registry\.server|runtime\.server|prisma|\/data\/|\.json)/
		);
		expect(source, file).not.toMatch(/\b(?:fetch|localStorage|sessionStorage|Math\.random)\s*\(/);
	}
});

it('browser-safe mode contracts do not import server implementations', () => {
	const contracts = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((file) =>
		/(?:^|\/)contracts\.ts$/.test(file)
	);
	expect(contracts).toHaveLength(7);
	for (const file of contracts) {
		expect(readFileSync(`${root}${file}`, 'utf8'), file).not.toMatch(
			/from ['"][^'"]*(?:\.server|[$#]lib\/server\/|\$app\/|@prisma\/)/
		);
	}
});
