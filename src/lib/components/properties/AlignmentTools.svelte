<script lang="ts">
	import { editor } from '$lib/store.svelte';

	let selectedCount = $derived(editor.selectedNodeIds.length);
</script>

{#if selectedCount > 1}
	<div class="w-full space-y-4 border-t border-neutral-800 pt-4">
		<div class="space-y-2">
			<h3 class="text-[10px] font-bold text-neutral-500 uppercase">Align</h3>
			<div class="grid grid-cols-4 gap-1">
				<button
					class="flex h-8 items-center justify-center rounded border border-neutral-700 bg-neutral-800 text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white"
					onclick={() => editor.alignLeft()}
					title="Align Left"
				>
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<line x1="4" y1="4" x2="4" y2="20" />
						<rect x="8" y="6" width="12" height="4" />
						<rect x="8" y="14" width="8" height="4" />
					</svg>
				</button>
				<button
					class="flex h-8 items-center justify-center rounded border border-neutral-700 bg-neutral-800 text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white"
					onclick={() => editor.alignCenterHorizontal()}
					title="Align Center Horizontal"
				>
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<line x1="12" y1="4" x2="12" y2="20" />
						<rect x="4" y="6" width="16" height="4" />
						<rect x="6" y="14" width="12" height="4" />
					</svg>
				</button>
				<button
					class="flex h-8 items-center justify-center rounded border border-neutral-700 bg-neutral-800 text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white"
					onclick={() => editor.alignRight()}
					title="Align Right"
				>
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<line x1="20" y1="4" x2="20" y2="20" />
						<rect x="4" y="6" width="12" height="4" />
						<rect x="8" y="14" width="8" height="4" />
					</svg>
				</button>
				<button
					class="flex h-8 items-center justify-center rounded border border-neutral-700 bg-neutral-800 text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white"
					onclick={() => editor.alignTop()}
					title="Align Top"
				>
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<line x1="4" y1="4" x2="20" y2="4" />
						<rect x="6" y="8" width="4" height="12" />
						<rect x="14" y="8" width="4" height="8" />
					</svg>
				</button>
				<button
					class="flex h-8 items-center justify-center rounded border border-neutral-700 bg-neutral-800 text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white"
					onclick={() => editor.alignCenterVertical()}
					title="Align Center Vertical"
				>
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<line x1="4" y1="12" x2="20" y2="12" />
						<rect x="6" y="4" width="4" height="16" />
						<rect x="14" y="6" width="4" height="12" />
					</svg>
				</button>
				<button
					class="flex h-8 items-center justify-center rounded border border-neutral-700 bg-neutral-800 text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white"
					onclick={() => editor.alignBottom()}
					title="Align Bottom"
				>
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<line x1="4" y1="20" x2="20" y2="20" />
						<rect x="6" y="4" width="4" height="12" />
						<rect x="14" y="8" width="4" height="8" />
					</svg>
				</button>
				<button
					class="col-span-2 flex h-8 items-center justify-center gap-1 rounded border border-neutral-700 bg-neutral-800 text-[10px] text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white"
					onclick={() => editor.alignToCanvasCenter()}
					title="Center on Canvas"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<rect x="3" y="3" width="18" height="18" rx="2" />
						<circle cx="12" cy="12" r="3" />
					</svg>
					Canvas Center
				</button>
			</div>
		</div>

		{#if selectedCount >= 3}
			<div class="space-y-2">
				<h3 class="text-[10px] font-bold text-neutral-500 uppercase">Distribute</h3>
				<div class="grid grid-cols-2 gap-1">
					<button
						class="flex h-8 items-center justify-center gap-1 rounded border border-neutral-700 bg-neutral-800 text-[10px] text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white"
						onclick={() => editor.distributeHorizontal()}
						title="Distribute Horizontally"
					>
						<svg
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
						>
							<rect x="4" y="5" width="4" height="14" />
							<rect x="10" y="7" width="4" height="10" />
							<rect x="16" y="5" width="4" height="14" />
						</svg>
						Horizontal
					</button>
					<button
						class="flex h-8 items-center justify-center gap-1 rounded border border-neutral-700 bg-neutral-800 text-[10px] text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white"
						onclick={() => editor.distributeVertical()}
						title="Distribute Vertically"
					>
						<svg
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
						>
							<rect x="5" y="4" width="14" height="4" />
							<rect x="7" y="10" width="10" height="4" />
							<rect x="5" y="16" width="14" height="4" />
						</svg>
						Vertical
					</button>
				</div>
			</div>
		{/if}
	</div>
{/if}
