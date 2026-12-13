<script lang="ts">
	import GamemodePicker from '#lib/features/gamemodes/common/components/GamemodePicker.svelte';
	import WrappedBanner from '#lib/features/wrapped/WrappedBanner.svelte';
</script>

<div class="width m-auto">
	<WrappedBanner />
	<GamemodePicker />
</div>

<style>
	.width {
		width: min(100%, 880px);
	}
</style>
