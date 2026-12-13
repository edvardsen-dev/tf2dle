<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { ArrowLeft, ArrowRight, Check, Flame, Share } from '@lucide/svelte';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { gameModes } from '#lib/features/gamemodes/common/gamemodes.ts';
	import {
		buildWrapped,
		buildWrappedShareText,
		type WrappedSummary
	} from '#lib/features/wrapped/wrapped.ts';
	import type { PageProps } from './$types.js';

	type SlideId =
		| 'intro'
		| 'wins'
		| 'favourite'
		| 'first-try'
		| 'average'
		| 'hardest'
		| 'streak'
		| 'class'
		| 'summary';

	let { data }: PageProps = $props();

	let summary = $state<WrappedSummary | null>(null);
	let index = $state(0);
	let copied = $state(false);

	onMount(() => {
		summary = buildWrapped(localStorage, gameModes, new Date().toISOString().slice(0, 10));
	});

	const icons = Object.fromEntries(gameModes.map((mode) => [mode.mode, mode.icon]));
	const slides = $derived.by<SlideId[]>(() => {
		if (!summary || summary.totalWins === 0) return [];
		const list: SlideId[] = ['intro', 'wins', 'favourite'];
		if (summary.firstTryWins > 0) list.push('first-try');
		list.push('average');
		if (summary.hardestWin && summary.hardestWin.guesses > 1) list.push('hardest');
		if (summary.bestStreak) list.push('streak');
		list.push('class', 'summary');
		return list;
	});
	const slide = $derived(slides[index]);
	const maxWins = $derived(Math.max(1, ...(summary?.modes.map((mode) => mode.wins) ?? [])));
	const maxBucket = $derived(Math.max(1, ...(summary?.distribution ?? [])));
	// At least six columns, so one or two bars don't fill the whole chart.
	const chart = $derived(
		Array.from(
			{ length: Math.max(6, summary?.distribution.length ?? 0) },
			(_, i) => summary?.distribution[i] ?? 0
		)
	);

	function go(step: number) {
		index = Math.min(Math.max(index + step, 0), slides.length - 1);
	}

	function onKeydown(event: KeyboardEvent) {
		if (!slides.length || event.target instanceof HTMLInputElement) return;
		if (event.key === 'ArrowRight') go(1);
		if (event.key === 'ArrowLeft') go(-1);
	}

	function plural(count: number, word: string) {
		return `${count} ${count === 1 ? word : `${word}s`}`;
	}

	function percent(part: number, whole: number) {
		return whole > 0 ? Math.round((part / whole) * 100) : 0;
	}

	async function share() {
		if (!summary) return;
		try {
			await navigator.clipboard.writeText(
				buildWrappedShareText(summary, data.year, `${location.origin}/wrapped`)
			);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			toast.error('Could not copy your Wrapped to the clipboard.');
		}
	}
</script>

<svelte:head>
	<title>TF2DLE - Wrapped {data.year}</title>
</svelte:head>

<svelte:window onkeydown={onKeydown} />

{#snippet label(text: string)}
	<p class="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{text}</p>
{/snippet}

<Card.Root class="relative">
	<Card.Header class="gap-3">
		<div class="flex items-start justify-between gap-4">
			<div class="grid gap-1.5">
				<Card.Title>Wrapped {data.year}</Card.Title>
				<Card.Description>Your daily challenges, as saved in this browser</Card.Description>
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
			<p class="font-medium">No wins saved in this browser yet.</p>
			<p class="max-w-sm text-sm text-muted-foreground">
				Solve a daily challenge and come back to see your year.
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
				{@render label(`Wrapped ${data.year}`)}
				<p class="text-2xl font-semibold">Your year on TF2DLE</p>
				<p class="max-w-sm text-sm text-muted-foreground">
					A look back at every win saved in this browser. Wins from other devices aren't included.
				</p>
			{:else if slide === 'wins'}
				{@render label('Challenges solved')}
				<p class="text-6xl font-semibold tabular-nums">{s.totalWins}</p>
				<p class="text-muted-foreground">across {plural(s.modesPlayed, 'game mode')}</p>
			{:else if slide === 'favourite' && s.favourite}
				{@const Icon = icons[s.favourite.mode]}
				{@render label('Most solved mode')}
				<p class="flex items-center gap-3 text-4xl font-semibold">
					{#if Icon}<Icon class="size-8 text-primary" aria-hidden="true" />{/if}
					{s.favourite.name}
				</p>
				<p class="text-sm text-muted-foreground">
					{#if s.modesPlayed === 1}
						All {plural(s.favourite.wins, 'win')} so far. {s.modes.length - 1} more modes to try.
					{:else}
						{s.favourite.wins} of your {s.totalWins} wins ({percent(
							s.favourite.wins,
							s.totalWins
						)}%)
					{/if}
				</p>
				<ul class="mt-2 grid w-full max-w-md gap-2" aria-label="Wins per game mode">
					{#each s.modes.toSorted((a, b) => b.wins - a.wins) as mode (mode.mode)}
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
									style="width: {(mode.wins / maxWins) * 100}%"
								></span>
							</span>
							<span class="text-right tabular-nums">{mode.wins || ''}</span>
						</li>
					{/each}
				</ul>
			{:else if slide === 'first-try'}
				{@render label('Solved on the first guess')}
				<p class="text-6xl font-semibold tabular-nums">{s.firstTryWins}</p>
				<p class="text-muted-foreground">
					{percent(s.firstTryWins, s.totalWins)}% of your wins
				</p>
			{:else if slide === 'average'}
				{@render label('Guesses per win')}
				<p class="text-6xl font-semibold tabular-nums">{s.averageGuesses?.toFixed(1)}</p>
				{#if s.bestMode && s.toughestMode}
					<p class="text-sm text-muted-foreground">
						Best in <span class="text-foreground">{s.bestMode.name}</span>
						({s.bestMode.averageGuesses?.toFixed(1)}), hardest in
						<span class="text-foreground">{s.toughestMode.name}</span>
						({s.toughestMode.averageGuesses?.toFixed(1)})
					</p>
				{/if}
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
									title="{plural(count, 'win')} in {plural(i + 1, 'guess')}"
								></div>
							</div>
							<span class="text-xs text-muted-foreground">{i + 1}</span>
						</div>
					{/each}
				</div>
			{:else if slide === 'hardest' && s.hardestWin}
				{@render label('Longest solve')}
				<p class="text-6xl font-semibold tabular-nums">{s.hardestWin.guesses}</p>
				<p class="text-muted-foreground">guesses for one {s.hardestWin.mode.name} challenge</p>
			{:else if slide === 'streak' && s.bestStreak}
				{@render label('Current streak')}
				<p class="flex items-center gap-2 text-6xl font-semibold tabular-nums">
					<Flame class="size-10 text-primary" aria-hidden="true" />{s.bestStreak.streak}
				</p>
				<p class="text-muted-foreground">days in a row in {s.bestStreak.mode.name}</p>
			{:else if slide === 'class'}
				{@render label('Your class')}
				<p class="text-5xl font-semibold">{s.playerClass.name}</p>
				<p class="max-w-sm text-muted-foreground">{s.playerClass.tagline}</p>
			{:else if slide === 'summary'}
				{@render label(`Wrapped ${data.year}`)}
				<dl class="grid w-full grid-cols-2 gap-2 text-center text-sm sm:grid-cols-3">
					{#each [['Wins', s.totalWins], ['Most solved', s.favourite?.name], ['First guess', s.firstTryWins], ['Guesses per win', s.averageGuesses?.toFixed(1)], ['Modes played', s.modesPlayed], ['Class', s.playerClass.name]] as [name, value]}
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
				<p class="text-xs text-muted-foreground">Clearing your stats in Settings resets Wrapped.</p>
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
