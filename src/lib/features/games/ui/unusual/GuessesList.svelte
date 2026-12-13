<script lang="ts">
	import { CDN_URL } from '#lib/constants.ts';
	import type { UnusualFeedback } from '#lib/features/games/unusual/contracts.ts';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fade } from 'svelte/transition';

	// The guesses made by the user
	let { guesses }: { guesses: UnusualFeedback[] } = $props();
</script>

<div class="grid gap-4">
	{#if guesses.length > 0}
		<div class="flex gap-4 font-semibold">
			<p class="w-20">Image</p>
			<p>Name</p>
		</div>
	{/if}
	{#each guesses as guess (guess.name)}
		{@const fadeDuration = prefersReducedMotion.current ? 0 : 500}
		<div class="flex gap-4">
			<div class="relative size-20 rounded-sm overflow-hidden">
				<div class="absolute inset-0 bg-muted animate-pulse motion-reduce:animate-none"></div>
				<img
					in:fade={{ duration: fadeDuration }}
					src="{CDN_URL}/unusuals/{guess.thumbnail}.png"
					alt={guess.name}
					class="size-full rounded-sm relative z-10"
				/>
			</div>
			<p
				in:fade={{ duration: fadeDuration, delay: fadeDuration * 1 }}
				class="flex items-center rounded-sm flex-grow justify-center {guess.correct
					? 'bg-correct text-correct-foreground'
					: 'bg-incorrect text-incorrect-foreground'}"
			>
				{guess.name}
			</p>
		</div>
	{/each}
</div>
