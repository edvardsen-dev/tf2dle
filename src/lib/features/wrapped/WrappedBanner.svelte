<script lang="ts">
	import { onMount } from 'svelte';
	import { ArrowRight, Gift, X } from '@lucide/svelte';
	import { gameModes } from '#lib/features/gamemodes/common/gamemodes.ts';
	import { buildWrapped } from './wrapped.ts';
	import { isWrappedSeason, wrappedVersion, wrappedYear } from './season.ts';
	import { buildYearlyWrapped } from './yearly.ts';

	// Stores the year it was closed, so the banner comes back next December.
	const DISMISSED_KEY = 'wrapped_banner_dismissed';

	let year = $state<number | null>(null);

	// Only show it in season, to players with something to wrap up, until they close it.
	onMount(() => {
		const now = new Date();
		if (!isWrappedSeason(now)) return;
		if (localStorage.getItem(DISMISSED_KEY) === String(wrappedYear(now))) return;
		const current = wrappedYear(now);
		const hasData =
			wrappedVersion(current) === 'legacy'
				? buildWrapped(localStorage, gameModes, now.toISOString().slice(0, 10)).totalWins > 0
				: buildYearlyWrapped(localStorage, gameModes, current).daysPlayed > 0;
		if (hasData) year = current;
	});

	function dismiss() {
		if (year) localStorage.setItem(DISMISSED_KEY, String(year));
		year = null;
	}
</script>

{#if year}
	<div
		class="relative mb-4 flex items-center rounded-xl border border-primary/30 bg-primary/5 shadow-sm shadow-primary/5"
		data-testid="wrappedBanner"
	>
		<a
			href="/wrapped"
			class="group flex flex-1 items-center gap-3 rounded-xl p-4 pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
		>
			<span class="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
				<Gift class="size-5" aria-hidden="true" />
			</span>
			<span class="grid flex-1 gap-0.5">
				<span class="font-semibold">Your Wrapped {year} is ready</span>
				<span class="text-sm text-muted-foreground">Look back at your wins this year</span>
			</span>
			<ArrowRight
				class="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
				aria-hidden="true"
			/>
		</a>
		<button
			type="button"
			onclick={dismiss}
			aria-label="Hide the Wrapped banner"
			data-testid="dismissWrappedBanner"
			class="mr-2 grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
		>
			<X class="size-4" aria-hidden="true" />
		</button>
	</div>
{/if}
