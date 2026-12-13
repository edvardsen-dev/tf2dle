<script lang="ts">
	import { Gift, Scroll } from '@lucide/svelte';
	import Settings from '#lib/components/Settings.svelte';
	import {
		latestUpdateId,
		lastViewedUpdate,
		muteUpdateNotifications
	} from '#lib/features/patchNotes/index.ts';
	import LogoHat from '#lib/features/theme/components/LogoHat.svelte';
	import { isWrappedSeason, wrappedYear } from '#lib/features/wrapped/wrapped.ts';

	// Shown all December, and gone on January 1st without a deploy.
	const now = new Date();
	const wrapped = isWrappedSeason(now) ? wrappedYear(now) : null;

	const hasViewedUpdates = $derived(
		$muteUpdateNotifications || $lastViewedUpdate === latestUpdateId
	);
</script>

<header class="flex items-center justify-center">
	<Settings />
	<a href="/" class="cursor-pointer relative">
		<LogoHat />
		<img class="w-80" src="/images/logo.png" alt="logo" />
	</a>
	<a
		href="/patch-notes"
		class="text-muted-foreground relative"
		title="Updates"
		aria-label="Updates"
	>
		<Scroll />
		{#if !hasViewedUpdates}
			<div class="size-[5px] bg-primary rounded-full absolute -top-1 -right-1"></div>
		{/if}
	</a>
	{#if wrapped}
		<a
			href="/wrapped"
			class="ml-4 text-muted-foreground"
			title="Wrapped {wrapped}"
			aria-label="Wrapped {wrapped}"
			data-testid="wrappedLink"
		>
			<Gift />
		</a>
	{/if}
</header>
