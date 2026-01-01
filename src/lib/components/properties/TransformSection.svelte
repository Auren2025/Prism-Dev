<script lang="ts">
	import { editor } from '$lib/store.svelte';
	import { INPUT_STYLE } from '$lib/constants';
	import type { PrismNode } from '$lib/schema';

	let { node }: { node: PrismNode } = $props();

	function stopPropagation(e: Event) {
		e.stopPropagation();
	}
</script>

<div class="space-y-3">
	<div class="space-y-2">
		<h3 class="text-[10px] font-bold text-neutral-500 uppercase">Layout</h3>
		<div class="grid grid-cols-2 gap-2">
			<label class="flex cursor-text items-center gap-2">
				<span class="w-4 text-[10px] text-neutral-500">X</span>
				<input
					type="number"
					value={node.x}
					oninput={(e) => editor.updateNode(node.id, { x: Number(e.currentTarget.value) })}
					onchange={() => editor.snapshot()}
					class={INPUT_STYLE}
					onkeydown={stopPropagation}
				/>
			</label>
			<label class="flex cursor-text items-center gap-2">
				<span class="w-4 text-[10px] text-neutral-500">Y</span>
				<input
					type="number"
					value={node.y}
					oninput={(e) => editor.updateNode(node.id, { y: Number(e.currentTarget.value) })}
					onchange={() => editor.snapshot()}
					class={INPUT_STYLE}
					onkeydown={stopPropagation}
				/>
			</label>
		</div>
		{#if node.type === 'rect' || node.type === 'circle'}
			<div class="grid grid-cols-2 gap-2">
				<label class="flex cursor-text items-center gap-2">
					<span class="w-4 text-[10px] text-neutral-500">W</span>
					<input
						type="number"
						value={node.width}
						oninput={(e) => editor.updateNode(node.id, { width: Number(e.currentTarget.value) })}
						onchange={() => editor.snapshot()}
						class={INPUT_STYLE}
						onkeydown={stopPropagation}
					/>
				</label>
				<label class="flex cursor-text items-center gap-2">
					<span class="w-4 text-[10px] text-neutral-500">H</span>
					<input
						type="number"
						value={node.height}
						oninput={(e) => editor.updateNode(node.id, { height: Number(e.currentTarget.value) })}
						onchange={() => editor.snapshot()}
						class={INPUT_STYLE}
						onkeydown={stopPropagation}
					/>
				</label>
			</div>
		{/if}
		<div class="grid grid-cols-2 gap-2">
			<label class="flex cursor-text items-center gap-2">
				<span class="w-4 text-[10px] text-neutral-500">R</span>
				<input
					type="number"
					value={node.rotation}
					oninput={(e) => editor.updateNode(node.id, { rotation: Number(e.currentTarget.value) })}
					onchange={() => editor.snapshot()}
					class={INPUT_STYLE}
					onkeydown={stopPropagation}
				/>
			</label>
			<label class="flex cursor-text items-center gap-2">
				<span class="w-4 text-[10px] text-neutral-500">O</span>
				<input
					type="number"
					value={node.opacity}
					oninput={(e) => editor.updateNode(node.id, { opacity: Number(e.currentTarget.value) })}
					onchange={() => editor.snapshot()}
					class={INPUT_STYLE}
					step="0.1"
					min="0"
					max="1"
					onkeydown={stopPropagation}
				/>
			</label>
		</div>
	</div>
</div>
