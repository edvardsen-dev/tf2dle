import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('$app/env', () => ({ browser: true, dev: true, building: false }));
vi.mock('$app/env/public', () => ({ PUBLIC_CDN_URL: '' }));
const { default: YearlyWrapped } = await import('#lib/features/wrapped/YearlyWrapped.svelte');

afterEach(() => {
	cleanup();
	localStorage.clear();
});

const won = (day: string, guesses: string[]) => ({
	v: 1, day, guesses, won: true, answer: guesses.at(-1), firstGuessAt: `${day}T09:00:00Z`, finishedAt: `${day}T09:05:00Z`
});

it('says so when nothing was played that year', async () => {
	localStorage.setItem('weapon_history', JSON.stringify([won('2026-12-01', ['Bat'])]));
	const { findByTestId } = render(YearlyWrapped, { year: 2027 });
	expect((await findByTestId('wrappedEmpty')).textContent).toContain('No daily challenges played in 2027');
});

it('walks through the slides and freezes the first view', async () => {
	localStorage.setItem('weapon_history', JSON.stringify([won('2027-03-01', ['Bat']), won('2027-03-02', ['Axe', 'Saw'])]));
	const { findByTestId, getByTestId } = render(YearlyWrapped, { year: 2027 });
	expect((await findByTestId('wrappedSlide')).dataset.slide).toBe('intro');
	await fireEvent.click(getByTestId('nextSlide'));
	expect(getByTestId('wrappedSlide').textContent).toContain('Days played');
	expect(getByTestId('wrappedSlide').textContent).toContain('2');
	expect(localStorage.getItem('wrapped_snapshot_2027')).not.toBeNull();
});

it('shows how many challenges were completed when hovering a calendar day', async () => {
	localStorage.setItem('weapon_history', JSON.stringify([won('2027-03-01', ['Bat'])]));
	localStorage.setItem('map_history', JSON.stringify([{ ...won('2027-03-01', ['Dustbowl']), won: false, answer: null, finishedAt: null }]));
	const { findByTestId, getByTestId, getAllByLabelText } = render(YearlyWrapped, { year: 2027 });
	await findByTestId('wrappedSlide');
	while (getByTestId('wrappedSlide').dataset.slide !== 'calendar') await fireEvent.click(getByTestId('nextSlide'));
	const [day] = getAllByLabelText(/^2027-03-01:/);
	await fireEvent.pointerEnter(day);
	expect(getByTestId('calendarTooltip').textContent).toContain('1 of 6 challenges completed (2 played)');
	await fireEvent.pointerLeave(day);
	expect(() => getByTestId('calendarTooltip')).toThrow();
});

it('keeps the scroll hint while the calendar overflows, even at the end', async () => {
	localStorage.setItem('weapon_history', JSON.stringify([won('2027-03-01', ['Bat'])]));
	const { findByTestId, getByTestId, queryByTestId } = render(YearlyWrapped, { year: 2027 });
	await findByTestId('wrappedSlide');
	while (getByTestId('wrappedSlide').dataset.slide !== 'calendar') await fireEvent.click(getByTestId('nextSlide'));
	const scroller = getByTestId('calendarScroll');
	Object.defineProperties(scroller, { clientWidth: { value: 300 }, scrollWidth: { value: 900, writable: true }, scrollLeft: { value: 0, writable: true } });
	await fireEvent.scroll(scroller);
	expect(queryByTestId('scrollHint')).not.toBeNull();
	scroller.scrollLeft = 600;
	await fireEvent.scroll(scroller);
	expect(queryByTestId('scrollHint')).not.toBeNull();
	(scroller as { scrollWidth: number }).scrollWidth = 300;
	await fireEvent.scroll(scroller);
	expect(queryByTestId('scrollHint')).toBeNull();
});
