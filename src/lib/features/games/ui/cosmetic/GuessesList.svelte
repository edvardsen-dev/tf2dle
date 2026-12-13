<script lang="ts">
	import { CDN_URL } from '#lib/constants.ts';
	import type { CosmeticFeedback } from '#lib/features/games/cosmetic/contracts.ts';
	import { prefersReducedMotion } from 'svelte/motion';
	import { scale } from 'svelte/transition';

	// The guesses made by the user
	let { guesses }: { guesses: CosmeticFeedback[] } = $props();
</script>

<div class="grid gap-2">
	{#each guesses as guess (guess.name)}
		<div
			in:scale={{ duration: prefersReducedMotion.current ? 0 : 500, start: 0.5 }}
			class="flex items-center justify-center rounded-sm py-2 {guess.correct
				? 'bg-correct text-correct-foreground'
				: 'bg-incorrect text-incorrect-foreground'}"
		>
			<img src="{CDN_URL}/cosmetics/{guess.thumbnail}.png" alt={guess.name} />
			<p class="text-sm">{guess.name}</p>
		</div>
	{/each}
</div>
