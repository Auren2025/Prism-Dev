<script lang="ts">
	import { editor } from '$lib/store.svelte';
	import { Square, Circle, Type, MousePointer2 } from '@lucide/svelte';

	// Determine icon based on node type
	function getIcon(type: 'rect' | 'circle' | 'text') {
		switch (type) {
			case 'rect':
				return Square;
			case 'circle':
				return Circle;
			case 'text':
				return Type;
			default:
				return MousePointer2;
		}
	}

	// Helper to get display name
	function getName(node: any) {
		if (node.type === 'text') {
			return node.content.slice(0, 15) + (node.content.length > 15 ? '...' : '') || 'Empty Text';
		}
		return node.type.charAt(0).toUpperCase() + node.type.slice(1);
	}

	let dragOverId = $state<string | null>(null);

	// Optimization: Derive reversed list to prevent re-creation on every render
	let reversedNodes = $derived([...editor.currentSlide.nodes].reverse());
</script>

<div
	class="absolute top-4 left-4 z-30 flex w-48 flex-col rounded-xl border border-neutral-700/50 bg-neutral-900/80 p-2 shadow-xl backdrop-blur-md"
	role="list"
	ondragend={() => {
		dragOverId = null;
	}}
>
	<div class="mb-2 border-b border-neutral-700/50 px-2 py-1">
		<span class="text-[10px] font-bold tracking-wider text-neutral-500 uppercase">Objects</span>
	</div>

	<div class="custom-scrollbar flex max-h-64 flex-col gap-1 overflow-y-auto pr-1">
		{#if editor.currentSlide.nodes.length === 0}
			<div class="py-4 text-center text-xs text-neutral-600">No objects</div>
		{:else}
			<!-- Show nodes in reverse order so topz-index is at top of list -->
			<!-- Important: The visual list is REVERSED (Top=Front), but the array is Bottom=Front. 
                So visual index 0 maps to array index (length-1). -->
			{#each reversedNodes as node, i (node.id)}
				{@const Icon = getIcon(node.type)}
				{@const isSelected = editor.selectedNodeIds.includes(node.id)}
				{@const realIndex = editor.currentSlide.nodes.length - 1 - i}

				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<div
					class="group flex cursor-pointer items-center gap-2 rounded border-2 px-2 py-1.5 transition-all
                    {isSelected
						? 'bg-blue-500/20 text-blue-100'
						: 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200'}
                    {dragOverId === node.id
						? 'border-blue-500 bg-blue-500/10'
						: 'border-transparent'}"
					role="button"
					tabindex="0"
					draggable={true}
					onclick={(e) => {
						e.stopPropagation();
						editor.selectNode(node.id, e.shiftKey || e.ctrlKey);
					}}
					ondragstart={(e) => {
						// Dragging starts
						if (e.dataTransfer) {
							e.dataTransfer.effectAllowed = 'move';
							// Store the ORIGINAL array index
							e.dataTransfer.setData('text/plain', realIndex.toString());
						}
					}}
					ondragenter={(e) => {
						e.preventDefault();
						dragOverId = node.id;
					}}
					ondragover={(e) => {
						// Allow dropping
						e.preventDefault();
						if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
						dragOverId = node.id;
					}}
					ondrop={(e) => {
						e.preventDefault();
						dragOverId = null;
						if (e.dataTransfer) {
							const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
							const toIndex = realIndex;

							if (!isNaN(fromIndex) && fromIndex !== toIndex) {
								editor.reorderNode(fromIndex, toIndex);
							}
						}
					}}
				>
					<div class="cursor-grab text-neutral-600 hover:text-neutral-400 active:cursor-grabbing">
						<!-- Drag Handle Icon (6 dots) -->
						<svg width="6" height="10" viewBox="0 0 6 10" fill="currentColor">
							<circle cx="1" cy="1" r="1" />
							<circle cx="1" cy="5" r="1" />
							<circle cx="1" cy="9" r="1" />
							<circle cx="5" cy="1" r="1" />
							<circle cx="5" cy="5" r="1" />
							<circle cx="5" cy="9" r="1" />
						</svg>
					</div>
					<Icon
						size={12}
						strokeWidth={2.5}
						class="pointer-events-none {isSelected
							? 'text-blue-400'
							: 'text-neutral-500 group-hover:text-neutral-400'}"
					/>
					<span class="pointer-events-none truncate text-xs select-none">{getName(node)}</span>
				</div>
			{/each}
		{/if}
	</div>
</div>

<style>
	/* Minimal scrollbar for this panel */
	.custom-scrollbar::-webkit-scrollbar {
		width: 4px;
	}
	.custom-scrollbar::-webkit-scrollbar-track {
		background: transparent;
	}
	.custom-scrollbar::-webkit-scrollbar-thumb {
		background: #404040;
		border-radius: 2px;
	}
	.custom-scrollbar::-webkit-scrollbar-thumb:hover {
		background: #525252;
	}
</style>
