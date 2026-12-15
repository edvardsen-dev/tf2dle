import { expect, it, vi } from 'vitest';

vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
const { buildCommandGroups } = await import('#lib/components/command/index.ts');

const navigation = (now: Date) => buildCommandGroups(now).find((group) => group.title === 'Navigation')!.commands;

it('lists every game mode, including Warpaint', () => {
	const modes = navigation(new Date('2026-06-01T00:00:00Z')).find((command) => command.label === 'Gamemodes')!;
	expect(modes.options?.map((option) => option.value)).toEqual(['weapon', 'weapon-2', 'map', 'cosmetic', 'unusual', 'warpaint']);
});

it('lists Wrapped only while it is open', () => {
	const labels = (date: string) => navigation(new Date(date)).map((command) => command.label);
	expect(labels('2026-12-15T12:00:00Z')).toContain('Wrapped 2026');
	expect(labels('2027-01-01T00:00:00Z')).not.toContain('Wrapped 2026');
	expect(labels('2027-12-09T12:00:00Z')).not.toContain('Wrapped 2027');
	expect(labels('2027-12-10T00:00:00Z')).toContain('Wrapped 2027');
});
