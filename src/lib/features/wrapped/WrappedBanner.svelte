<script lang="ts">
	import { onMount } from 'svelte';
	import { ArrowRight, Gift } from '@lucide/svelte';
	import { gameModes } from '#lib/features/gamemodes/common/gamemodes.ts';
	import { buildWrapped } from './wrapped.ts';

	let year = $state<number | null>(null);

	// Wrapped season is December. Only show it to players with something to wrap up.
	onMount(() => {
		const now = new Date();
		if (now.getUTCMonth() !== 11) return;
		const { totalWins } = buildWrapped(localStorage, gameModes, now.toISOString().slice(0, 10));
		if (totalWins > 0) year = now.getUTCFullYear();
	});
</script>

{#if year}
	<a
		href="/wrapped"
		data-testid="wrappedBanner"
		class="group mb-4 flex items-center gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4 transition-colors hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none"
	>
		<span class="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/20 text-primary">
			<Gift class="size-5" aria-hidden="true" />
		</span>
		<span class="grid flex-1 gap-0.5">
			<span class="font-semibold">Your TF2DLE Wrapped {year} is here</span>
			<span class="text-sm text-muted-foreground"
				>See your wins, favourite mode and your class.</span
			>
		</span>
		<ArrowRight
			class="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
			aria-hidden="true"
		/>
	</a>
{/if}
