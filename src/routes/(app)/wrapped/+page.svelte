<script lang="ts">
	import LegacyWrapped from '#lib/features/wrapped/LegacyWrapped.svelte';
	import YearlyWrapped from '#lib/features/wrapped/YearlyWrapped.svelte';
	import type { PageProps } from './$types.js';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>TF2DLE - Wrapped {data.year}</title>
</svelte:head>

{#if data.version === 'legacy'}
	<LegacyWrapped year={data.year} />
{:else}
	<YearlyWrapped year={data.year} />
{/if}
