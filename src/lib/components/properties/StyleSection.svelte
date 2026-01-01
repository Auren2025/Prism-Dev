<script lang="ts">
	import { editor } from '$lib/store.svelte';
	import { INPUT_STYLE } from '$lib/constants';
	import type { PrismNode } from '$lib/schema';

	let { node }: { node: PrismNode } = $props();

	function stopPropagation(e: Event) {
		e.stopPropagation();
	}
</script>

<div class="space-y-4">
	<!-- Style Props -->
	<div class="space-y-2">
		<h3 class="text-[10px] font-bold text-neutral-500 uppercase">Style</h3>
		{#if node.type !== 'text'}
			<label class="group flex cursor-pointer items-center justify-between">
				<span class="text-xs text-neutral-400">Fill</span>
				<div class="flex items-center gap-2">
					<input
						type="color"
						value={node.fill}
						oninput={(e) => editor.updateNode(node.id, { fill: e.currentTarget.value })}
						onchange={() => editor.snapshot()}
						class="h-5 w-8 cursor-pointer rounded border border-neutral-700 bg-transparent p-0"
					/>
					<span
						class="text-[10px] text-neutral-500 uppercase transition-colors group-hover:text-neutral-300"
					>
						{node.fill}
					</span>
				</div>
			</label>
		{/if}

		{#if node.type === 'rect'}
			<label class="flex items-center justify-between">
				<span class="text-xs text-neutral-400">Radius</span>
				<input
					type="number"
					value={node.cornerRadius}
					oninput={(e) =>
						editor.updateNode(node.id, { cornerRadius: Number(e.currentTarget.value) })}
					onchange={() => editor.snapshot()}
					class="{INPUT_STYLE} w-16 text-right"
					onkeydown={stopPropagation}
				/>
			</label>
		{/if}
	</div>

	<!-- Text Props -->
	{#if node.type === 'text'}
		<div class="space-y-2">
			<h3 class="text-[10px] font-bold text-neutral-500 uppercase">Typography</h3>
			<textarea
				value={node.content}
				oninput={(e) => editor.updateNode(node.id, { content: e.currentTarget.value })}
				onchange={() => editor.snapshot()}
				class="{INPUT_STYLE} h-20 resize-none font-sans"
				placeholder="Text content"
				onkeydown={stopPropagation}
			></textarea>
			<div class="grid grid-cols-2 gap-2">
				<label class="flex items-center gap-2">
					<span class="text-[10px] text-neutral-500">Size</span>
					<input
						type="number"
						value={node.fontSize}
						oninput={(e) => editor.updateNode(node.id, { fontSize: Number(e.currentTarget.value) })}
						onchange={() => editor.snapshot()}
						class={INPUT_STYLE}
						onkeydown={stopPropagation}
					/>
				</label>
				<label class="flex items-center gap-2">
					<span class="text-[10px] text-neutral-500">Color</span>
					<input
						type="color"
						value={node.fill}
						oninput={(e) => editor.updateNode(node.id, { fill: e.currentTarget.value })}
						onchange={() => editor.snapshot()}
						class="h-6 w-full cursor-pointer rounded border border-neutral-700 bg-transparent p-0"
					/>
				</label>
			</div>
		</div>
	{/if}
</div>
