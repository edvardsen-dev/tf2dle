<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { ArrowLeft, ArrowRight, Check, Flame, Share } from '@lucide/svelte';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { gameModes } from '#lib/features/gamemodes/common/gamemodes.ts';
	import {
		buildYearlyShareText,
		loadYearlyWrapped,
		type YearlySummary
	} from '#lib/features/wrapped/yearly.ts';

	type SlideId =
		| 'intro'
		| 'days'
		| 'wins'
		| 'favourite'
		| 'average'
		| 'first-try'
		| 'streak'
		| 'nemesis'
		| 'comfort'
		| 'habits'
		| 'calendar'
		| 'class'
		| 'summary';

	let { year }: { year: number } = $props();

	let summary = $state<YearlySummary | null>(null);
	let index = $state(0);
	let copied = $state(false);

	onMount(() => {
		summary = loadYearlyWrapped(localStorage, gameModes, year, new Date()).summary;
	});

	const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
	const WEEKDAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
	const TIME_OF_DAY = {
		morning: ['Early bird', 'Most days start with a morning guess.'],
		afternoon: ['Lunch break regular', 'Most days start with an afternoon guess.'],
		evening: ['Evening player', 'Most days start with an evening guess.'],
		night: ['Night owl', 'Most days start after dark.']
	} as const;

	const icons = Object.fromEntries(gameModes.map((mode) => [mode.mode, mode.icon]));
	const slides = $derived.by<SlideId[]>(() => {
		if (!summary || summary.daysPlayed === 0) return [];
		const list: SlideId[] = ['intro', 'days', 'wins', 'favourite'];
		if (summary.averageGuesses !== null) list.push('average');
		if (summary.firstTries.length > 0) list.push('first-try');
		if (summary.longestStreak > 1) list.push('streak');
		if (summary.nemesis) list.push('nemesis');
		if (summary.comfortPick) list.push('comfort');
		if (summary.busiestMonth) list.push('habits');
		list.push('calendar', 'class', 'summary');
		return list;
	});
	const slide = $derived(slides[index]);
	const maxDays = $derived(Math.max(1, ...(summary?.modes.map((mode) => mode.daysPlayed) ?? [])));
	const maxBucket = $derived(Math.max(1, ...(summary?.distribution ?? [])));
	// At least six columns, so one or two bars don't fill the whole chart.
	const chart = $derived(
		Array.from(
			{ length: Math.max(6, summary?.distribution.length ?? 0) },
			(_, i) => summary?.distribution[i] ?? 0
		)
	);
	// One row per month, one cell per day; empty cells pad the months to the same width.
	const months = $derived(
		MONTHS.map((name, month) => {
			const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
			return {
				name,
				days: Array.from({ length }, (_, i) => {
					const day = `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
					return { day, ...(summary?.calendar[day] ?? { played: 0, won: 0 }) };
				})
			};
		})
	);

	function go(step: number) {
		index = Math.min(Math.max(index + step, 0), slides.length - 1);
	}

	function onKeydown(event: KeyboardEvent) {
		if (!slides.length || event.target instanceof HTMLInputElement) return;
		if (event.key === 'ArrowRight') go(1);
		if (event.key === 'ArrowLeft') go(-1);
	}

	function plural(count: number, word: string, many = `${word}s`) {
		return `${count} ${count === 1 ? word : many}`;
	}

	function percent(part: number, whole: number) {
		return whole > 0 ? Math.round((part / whole) * 100) : 0;
	}

	function cellClass(cell: { played: number; won: number }) {
		if (cell.played === 0) return 'bg-muted';
		const share = cell.won / gameModes.length;
		if (share >= 1) return 'bg-primary';
		if (share >= 0.5) return 'bg-primary/70';
		if (cell.won > 0) return 'bg-primary/40';
		return 'bg-primary/15';
	}

	async function share() {
		if (!summary) return;
		try {
			await navigator.clipboard.writeText(buildYearlyShareText(summary, `${location.origin}/wrapped`));
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			toast.error('Could not copy your Wrapped to the clipboard.');
		}
	}
</script>

<svelte:window onkeydown={onKeydown} />

{#snippet label(text: string)}
	<p class="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{text}</p>
{/snippet}

<Card.Root class="relative">
	<Card.Header class="gap-3">
		<div class="flex items-start justify-between gap-4">
			<div class="grid gap-1.5">
				<Card.Title>Wrapped {year}</Card.Title>
				<Card.Description>Your {year} daily challenges, as saved in this browser</Card.Description>
			</div>
			{#if slides.length}
				<span class="pt-0.5 text-sm text-muted-foreground tabular-nums">
					{index + 1} / {slides.length}
				</span>
			{/if}
		</div>
		{#if slides.length}
			<div class="flex gap-1" role="tablist" aria-label="Wrapped slides">
				{#each slides as id, i (id)}
					<button
						type="button"
						role="tab"
						aria-selected={i === index}
						aria-label="Slide {i + 1} of {slides.length}"
						class="h-1 flex-1 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring {i <=
						index
							? 'bg-primary'
							: 'bg-secondary'}"
						onclick={() => (index = i)}
					></button>
				{/each}
			</div>
		{/if}
	</Card.Header>

	{#if summary === null}
		<Card.Content>
			<div class="h-72 animate-pulse rounded-md bg-muted/20" aria-busy="true"></div>
		</Card.Content>
	{:else if slides.length === 0}
		<Card.Content
			class="grid justify-items-center gap-4 py-8 text-center"
			data-testid="wrappedEmpty"
		>
			<p class="font-medium">No daily challenges played in {year} in this browser.</p>
			<p class="max-w-sm text-sm text-muted-foreground">
				Wrapped is built from the games saved on this device, so there's nothing to look back on
				this year.
			</p>
			<Button href="/">Play today's challenges</Button>
		</Card.Content>
	{:else}
		{@const s = summary}
		<Card.Content
			class="grid min-h-80 content-center justify-items-center gap-3 text-center"
			aria-live="polite"
			data-testid="wrappedSlide"
			data-slide={slide}
		>
			{#if slide === 'intro'}
				{@render label(`Wrapped ${year}`)}
				<p class="text-2xl font-semibold">Your {year} on TF2DLE</p>
				<p class="max-w-sm text-sm text-muted-foreground">
					A look back at every daily challenge you played this year in this browser. Games on other
					devices aren't included.
				</p>
			{:else if slide === 'days'}
				{@render label('Days played')}
				<p class="text-6xl font-semibold tabular-nums">{s.daysPlayed}</p>
				<p class="text-muted-foreground">
					with {plural(s.totalGuesses, 'guess', 'guesses')} along the way
				</p>
			{:else if slide === 'wins'}
				{@render label('Challenges solved')}
				<p class="text-6xl font-semibold tabular-nums">{s.totalWins}</p>
				<p class="text-muted-foreground">
					{percent(s.totalWins, s.totalWins + s.losses)}% win rate{#if s.losses > 0}, {plural(
							s.losses,
							'challenge'
						)} left unsolved{/if}
				</p>
			{:else if slide === 'favourite' && s.favourite}
				{@const Icon = icons[s.favourite.mode]}
				{@render label('Most played mode')}
				<p class="flex items-center gap-3 text-4xl font-semibold">
					{#if Icon}<Icon class="size-8 text-primary" aria-hidden="true" />{/if}
					{s.favourite.name}
				</p>
				<p class="text-sm text-muted-foreground">
					Played on {plural(s.favourite.daysPlayed, 'day')}, {percent(
						s.favourite.wins,
						s.favourite.daysPlayed
					)}% won
				</p>
				<ul class="mt-2 grid w-full max-w-md gap-2" aria-label="Days played per game mode">
					{#each s.modes.toSorted((a, b) => b.daysPlayed - a.daysPlayed) as mode (mode.mode)}
						{@const ModeIcon = icons[mode.mode]}
						<li class="grid grid-cols-[1.25rem_5rem_1fr_2rem] items-center gap-2 text-sm">
							{#if ModeIcon}<ModeIcon
									class="size-4 text-muted-foreground"
									aria-hidden="true"
								/>{/if}
							<span class="truncate text-left text-muted-foreground">{mode.name}</span>
							<span class="h-5 rounded-sm bg-muted">
								<span
									class="block h-full rounded-sm bg-primary"
									style="width: {(mode.daysPlayed / maxDays) * 100}%"
								></span>
							</span>
							<span class="text-right tabular-nums">{mode.daysPlayed || ''}</span>
						</li>
					{/each}
				</ul>
			{:else if slide === 'average'}
				{@render label('Guesses per win')}
				<p class="text-6xl font-semibold tabular-nums">{s.averageGuesses?.toFixed(1)}</p>
				<div
					class="mt-2 flex h-28 w-full max-w-md items-end gap-1"
					aria-label="Wins by number of guesses"
				>
					{#each chart as count, i}
						<div class="grid flex-1 justify-items-center gap-1">
							<div class="flex h-24 w-full items-end rounded-sm bg-muted">
								<div
									class="w-full rounded-sm bg-primary"
									style="height: {(count / maxBucket) * 100}%"
									title="{plural(count, 'win')} in {plural(i + 1, 'guess', 'guesses')}"
								></div>
							</div>
							<span class="text-xs text-muted-foreground">{i + 1}</span>
						</div>
					{/each}
				</div>
			{:else if slide === 'first-try'}
				{@render label('Solved on the first guess')}
				<p class="text-6xl font-semibold tabular-nums">{s.firstTries.length}</p>
				<ul class="flex max-w-md flex-wrap justify-center gap-1.5 text-sm" aria-label="First-try answers">
					{#each s.firstTries.slice(0, 12) as win (win.mode + win.day)}
						<li class="rounded-md bg-muted/40 px-2 py-0.5">{win.answer}</li>
					{/each}
					{#if s.firstTries.length > 12}
						<li class="px-2 py-0.5 text-muted-foreground">and {s.firstTries.length - 12} more</li>
					{/if}
				</ul>
			{:else if slide === 'streak'}
				{@render label('Longest streak')}
				<p class="flex items-center gap-2 text-6xl font-semibold tabular-nums">
					<Flame class="size-10 text-primary" aria-hidden="true" />{s.longestStreak}
				</p>
				<p class="text-muted-foreground">days in a row with a win</p>
				{#if s.bestModeStreak && s.bestModeStreak.days > 1}
					<p class="text-sm text-muted-foreground">
						Best in one mode: {s.bestModeStreak.days} days of {s.bestModeStreak.mode}
					</p>
				{/if}
			{:else if slide === 'nemesis' && s.nemesis}
				{@render label('Your nemesis')}
				<p class="text-4xl font-semibold">{s.nemesis.answer}</p>
				<p class="text-muted-foreground">
					took {s.nemesis.guesses} guesses in {s.nemesis.mode}
				</p>
			{:else if slide === 'comfort' && s.comfortPick}
				{@render label('Comfort pick')}
				<p class="text-4xl font-semibold">{s.comfortPick.name}</p>
				<p class="text-muted-foreground">guessed {s.comfortPick.count} times, right or wrong</p>
			{:else if slide === 'habits' && s.busiestMonth}
				{@render label('How you play')}
				{#if s.timeOfDay}
					<p class="text-4xl font-semibold">{TIME_OF_DAY[s.timeOfDay][0]}</p>
					<p class="text-muted-foreground">{TIME_OF_DAY[s.timeOfDay][1]}</p>
				{/if}
				<p class="text-sm text-muted-foreground">
					Busiest month: <span class="text-foreground">{MONTHS[s.busiestMonth.month]}</span>
					({plural(s.busiestMonth.days, 'day')}){#if s.busiestWeekday}. Favourite day: <span
							class="text-foreground">{WEEKDAYS[s.busiestWeekday.weekday]}</span
						>{/if}
				</p>
			{:else if slide === 'calendar'}
				{@render label('Your year, day by day')}
				<div class="grid w-full max-w-md gap-1" aria-label="Modes won per day">
					{#each months as month (month.name)}
						<div class="grid grid-cols-[2rem_1fr] items-center gap-1">
							<span class="text-left text-xs text-muted-foreground">{month.name.slice(0, 3)}</span>
							<div class="grid grid-cols-[repeat(31,minmax(0,1fr))] gap-px">
								{#each month.days as cell (cell.day)}
									<span
										class="aspect-square rounded-[2px] {cellClass(cell)}"
										title="{cell.day}: {cell.won} of {cell.played} won"
									></span>
								{/each}
							</div>
						</div>
					{/each}
				</div>
				<p class="text-sm text-muted-foreground">
					{#if s.perfectDays > 0}
						{plural(s.perfectDays, 'perfect day')} with every mode won
					{:else}
						Darker days mean more modes won
					{/if}
				</p>
			{:else if slide === 'class'}
				{@render label('Your class')}
				<p class="text-5xl font-semibold">{s.playerClass.name}</p>
				<p class="max-w-sm text-muted-foreground">{s.playerClass.tagline}</p>
			{:else if slide === 'summary'}
				{@render label(`Wrapped ${year}`)}
				<dl class="grid w-full grid-cols-2 gap-2 text-center text-sm sm:grid-cols-3">
					{#each [['Days played', s.daysPlayed], ['Wins', s.totalWins], ['Win rate', `${percent(s.totalWins, s.totalWins + s.losses)}%`], ['Longest streak', s.longestStreak], ['First guess', s.firstTries.length], ['Class', s.playerClass.name]] as [name, value]}
						<div class="flex flex-col-reverse rounded-md bg-muted/20 p-3">
							<dt class="text-xs text-muted-foreground">{name}</dt>
							<dd class="text-lg font-semibold text-foreground">{value}</dd>
						</div>
					{/each}
				</dl>
				<Button onclick={share} class="w-full" data-testid="shareWrapped">
					{#if copied}<Check class="mr-2 size-4" /> Copied!{:else}<Share class="mr-2 size-4" />
						Share your Wrapped{/if}
				</Button>
				<p class="text-xs text-muted-foreground">
					Saved the first time you opened it, so it stays the same all December.
				</p>
			{/if}
		</Card.Content>
		<Card.Footer class="justify-between">
			<Button variant="ghost" onclick={() => go(-1)} disabled={index === 0}>
				<ArrowLeft class="mr-2 size-4" /> Back
			</Button>
			{#if index < slides.length - 1}
				<Button onclick={() => go(1)} data-testid="nextSlide">
					Next <ArrowRight class="ml-2 size-4" />
				</Button>
			{:else}
				<Button variant="ghost" href="/">Back to the games</Button>
			{/if}
		</Card.Footer>
	{/if}
</Card.Root>
