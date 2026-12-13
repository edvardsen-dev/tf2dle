<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';
	import { ChartArea, Dices, Flame, RotateCw } from '@lucide/svelte';
	import ColorExplanation from './ColorExplanation.svelte';
	import GameLoadingSkeleton from './GameLoadingSkeleton.svelte';
	import StatsDialog from './StatsDialog.svelte';
	import type { Snippet } from 'svelte';
	import WinterDecore from '#lib/features/theme/components/winter/WinterDecore.svelte';
	let { title, description, tries, streak, stats, loading, error, retry, children, footer, victory }: {
		title: string; description: string; tries: number; streak: number; stats: Array<number | null>;
		loading: boolean; error: boolean; retry: () => unknown; children: Snippet; footer: Snippet; victory: Snippet;
	} = $props();
	let openStatsDialog = $state(false);
</script>

<div class="grid gap-4">
	<Card.Root class="relative">
		<Card.Header>
			<div class="flex items-center justify-between">
				<div><Card.Title data-testId="title">{title}</Card.Title><Card.Description>{description}</Card.Description></div>
				<div class="flex gap-4">
					<p class="flex items-center gap-1"><Dices aria-label="Number of guesses" />{tries}</p>
					<p class="flex items-center gap-1"><Flame aria-label="Streak" />{streak}</p>
					<button onclick={() => openStatsDialog = true} aria-label="Open stats" data-testId="openStatsDialog" class="focus-visible:outline-2 focus-visible:outline-ring"><ChartArea /></button>
				</div>
			</div>
		</Card.Header>
		<Card.Content>
			<WinterDecore />
			{#if error}
				<div role="alert" class="grid justify-items-center gap-4 p-4">
					<p>Could not load today's puzzle. Please try again.</p>
					<button onclick={retry} data-testId="refresh" class="flex gap-2 items-center underline focus-visible:outline-2">Retry <RotateCw class="size-4" /></button>
				</div>
			{:else if loading}<GameLoadingSkeleton />
			{:else}{@render children()}{/if}
		</Card.Content>
		<Card.Footer class="text-sm text-muted-foreground justify-center">{@render footer()}</Card.Footer>
	</Card.Root>
	<ColorExplanation />
	<StatsDialog bind:open={openStatsDialog} {stats} />
	{@render victory()}
</div>
