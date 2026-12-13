<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { ArrowLeft, ArrowRight, Check, Share } from '@lucide/svelte';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { gameModes } from '#lib/features/gamemodes/common/gamemodes.ts';
	import {
		buildWrapped,
		buildWrappedShareText,
		type WrappedSummary
	} from '#lib/features/wrapped/wrapped.ts';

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

	let summary = $state<WrappedSummary | null>(null);
	let year = $state(new Date().getUTCFullYear());
	let index = $state(0);
	let copied = $state(false);

	onMount(() => {
		const now = new Date();
		year = now.getUTCFullYear();
		summary = buildWrapped(localStorage, gameModes, now.toISOString().slice(0, 10));
	});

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
	// Show at least six columns so one or two bars don't fill the whole chart.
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
				buildWrappedShareText(summary, year, `${location.origin}/wrapped`)
			);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			toast.error('Could not copy your Wrapped to the clipboard.');
		}
	}
</script>

<svelte:head>
	<title>TF2DLE - Wrapped {year}</title>
</svelte:head>

<svelte:window onkeydown={onKeydown} />

{#if summary === null}
	<Card.Root class="min-h-[28rem] animate-pulse" aria-busy="true"></Card.Root>
{:else if slides.length === 0}
	<Card.Root data-testid="wrappedEmpty">
		<Card.Header>
			<Card.Title>Your TF2DLE Wrapped {year}</Card.Title>
			<Card.Description>Nothing to wrap up yet.</Card.Description>
		</Card.Header>
		<Card.Content class="grid gap-4 text-sm text-muted-foreground">
			<p>
				Wrapped is built from the stats saved in this browser. Win a daily challenge and come back
				to see your year.
			</p>
			<Button href="/" class="w-fit">Play today's challenges</Button>
		</Card.Content>
	</Card.Root>
{:else if summary}
	{@const s = summary}
	<section class="grid gap-3" aria-roledescription="carousel" aria-label="Wrapped {year}">
		<div class="flex gap-1" role="tablist" aria-label="Wrapped slides">
			{#each slides as id, i (id)}
				<button
					type="button"
					role="tab"
					aria-selected={i === index}
					aria-label="Slide {i + 1} of {slides.length}"
					class="h-1.5 flex-1 rounded-full transition-colors motion-reduce:transition-none {i <=
					index
						? 'bg-primary'
						: 'bg-secondary'}"
					onclick={() => (index = i)}
				></button>
			{/each}
		</div>

		<Card.Root
			class="wrapped-card relative grid min-h-[28rem] overflow-hidden"
			aria-live="polite"
			data-testid="wrappedSlide"
			data-slide={slide}
		>
			{#key slide}
				<div class="slide grid content-center gap-6 p-6 sm:p-10">
					{#if slide === 'intro'}
						<p class="kicker">TF2DLE Wrapped</p>
						<h1 class="text-5xl font-bold tracking-tight sm:text-7xl">{year}</h1>
						<p class="max-w-md text-muted-foreground">
							Let's look back at your daily challenges. Everything here comes from this browser, so
							it counts all your saved wins, not only this year's.
						</p>
					{:else if slide === 'wins'}
						<p class="kicker">You took down</p>
						<p class="big">{s.totalWins}</p>
						<p class="text-lg">
							daily {s.totalWins === 1 ? 'challenge' : 'challenges'} across {plural(
								s.modesPlayed,
								'game mode'
							)}.
						</p>
					{:else if slide === 'favourite' && s.favourite}
						<p class="kicker">Your favourite mode</p>
						<p class="text-5xl font-bold sm:text-6xl">{s.favourite.name}</p>
						<p class="text-muted-foreground">
							{#if s.modesPlayed === 1}
								Every one of your {plural(s.favourite.wins, 'win')} so far. There are {s.modes
									.length - 1} more modes to try.
							{:else}
								{percent(s.favourite.wins, s.totalWins)}% of your wins, {plural(
									s.favourite.wins,
									'win'
								)} in total.
							{/if}
						</p>
						<ul class="grid gap-2" aria-label="Wins per game mode">
							{#each s.modes.toSorted((a, b) => b.wins - a.wins) as mode (mode.mode)}
								<li class="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-2 text-sm">
									<span class="truncate text-muted-foreground">{mode.name}</span>
									<span class="h-3 rounded-full bg-secondary">
										<span
											class="block h-full rounded-full bg-primary"
											style="width: {(mode.wins / maxWins) * 100}%"
										></span>
									</span>
									<span class="text-right tabular-nums">{mode.wins}</span>
								</li>
							{/each}
						</ul>
					{:else if slide === 'first-try'}
						<p class="kicker">Straight to the point</p>
						<p class="big">{s.firstTryWins}</p>
						<p class="text-lg">
							{s.firstTryWins === 1 ? 'time you' : 'times you'} got it on the very first guess.
						</p>
						<p class="text-muted-foreground">
							That's {percent(s.firstTryWins, s.totalWins)}% of all your wins.
						</p>
					{:else if slide === 'average'}
						<p class="kicker">On average you needed</p>
						<p class="big">{s.averageGuesses?.toFixed(1)}</p>
						<p class="text-lg">guesses per win.</p>
						{#if s.bestMode && s.toughestMode && s.bestMode !== s.toughestMode}
							<p class="text-muted-foreground">
								Sharpest in <span class="text-foreground">{s.bestMode.name}</span>
								({s.bestMode.averageGuesses?.toFixed(1)}), toughest in
								<span class="text-foreground">{s.toughestMode.name}</span>
								({s.toughestMode.averageGuesses?.toFixed(1)}).
							</p>
						{/if}
						<div class="flex h-28 items-end gap-1" aria-label="Wins by number of guesses">
							{#each chart as count, i}
								<div class="grid flex-1 justify-items-center gap-1">
									<div
										class="w-full rounded-t-sm bg-primary"
										style="height: {Math.max((count / maxBucket) * 88, count ? 3 : 0)}px"
										title="{plural(count, 'win')} in {plural(i + 1, 'guess')}"
									></div>
									<span class="text-[10px] text-muted-foreground">{i + 1}</span>
								</div>
							{/each}
						</div>
					{:else if slide === 'hardest' && s.hardestWin}
						<p class="kicker">Your longest fight</p>
						<p class="big">{s.hardestWin.guesses}</p>
						<p class="text-lg">guesses to crack one {s.hardestWin.mode.name} challenge.</p>
						<p class="text-muted-foreground">You didn't give up, and it paid off.</p>
					{:else if slide === 'streak' && s.bestStreak}
						<p class="kicker">Still going</p>
						<p class="big">{s.bestStreak.streak}</p>
						<p class="text-lg">days in a row in {s.bestStreak.mode.name}, and counting.</p>
						<p class="text-muted-foreground">Don't break it now.</p>
					{:else if slide === 'class'}
						<p class="kicker">Your TF2DLE class is</p>
						<p class="text-6xl font-bold sm:text-7xl">{s.playerClass.name}</p>
						<p class="text-lg text-muted-foreground">{s.playerClass.tagline}</p>
					{:else if slide === 'summary'}
						<p class="kicker">TF2DLE Wrapped {year}</p>
						<dl class="grid grid-cols-2 gap-3">
							<div class="stat">
								<dt>Wins</dt>
								<dd>{s.totalWins}</dd>
							</div>
							<div class="stat">
								<dt>Favourite mode</dt>
								<dd>{s.favourite?.name}</dd>
							</div>
							<div class="stat">
								<dt>First-try wins</dt>
								<dd>{s.firstTryWins}</dd>
							</div>
							<div class="stat">
								<dt>Guesses per win</dt>
								<dd>{s.averageGuesses?.toFixed(1)}</dd>
							</div>
							<div class="stat">
								<dt>Modes played</dt>
								<dd>{s.modesPlayed}</dd>
							</div>
							<div class="stat">
								<dt>Class</dt>
								<dd>{s.playerClass.name}</dd>
							</div>
						</dl>
						<Button onclick={share} class="w-fit" data-testid="shareWrapped">
							{#if copied}<Check class="mr-2 size-4" /> Copied!{:else}<Share class="mr-2 size-4" />
								Share your Wrapped{/if}
						</Button>
						<p class="text-xs text-muted-foreground">
							Stats live in this browser only. Clearing your stats in Settings resets them.
						</p>
					{/if}
				</div>
			{/key}
		</Card.Root>

		<div class="flex items-center justify-between">
			<Button variant="ghost" onclick={() => go(-1)} disabled={index === 0}>
				<ArrowLeft class="mr-2 size-4" /> Back
			</Button>
			<span class="text-xs text-muted-foreground tabular-nums">{index + 1} / {slides.length}</span>
			{#if index < slides.length - 1}
				<Button onclick={() => go(1)} data-testid="nextSlide">
					Next <ArrowRight class="ml-2 size-4" />
				</Button>
			{:else}
				<Button variant="ghost" href="/">Back to the games</Button>
			{/if}
		</div>
	</section>
{/if}

<style>
	:global(.wrapped-card) {
		background:
			radial-gradient(circle at 100% 0%, hsl(var(--primary) / 0.28), transparent 55%),
			radial-gradient(circle at 0% 100%, hsl(var(--primary) / 0.12), transparent 50%),
			hsl(var(--card));
	}
	.kicker {
		font-size: 0.75rem;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: hsl(var(--primary));
	}
	.big {
		font-size: clamp(4.5rem, 18vw, 8rem);
		font-weight: 800;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.stat {
		border-radius: 0.75rem;
		background: hsl(var(--secondary) / 0.5);
		padding: 0.75rem 1rem;
	}
	.stat dt {
		font-size: 0.75rem;
		color: hsl(var(--muted-foreground));
	}
	.stat dd {
		font-size: 1.25rem;
		font-weight: 700;
	}
	.slide {
		animation: slide-in 300ms ease-out;
	}
	@keyframes slide-in {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.slide {
			animation: none;
		}
	}
</style>
