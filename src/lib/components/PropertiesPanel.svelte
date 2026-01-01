<script lang="ts">
	import { editor } from '$lib/store.svelte';
	import { INPUT_STYLE } from '$lib/constants';
	import { ArrowUp, ArrowDown, Trash2, Layers } from '@lucide/svelte';
	import AlignmentTools from './properties/AlignmentTools.svelte';
	import TransformSection from './properties/TransformSection.svelte';
	import StyleSection from './properties/StyleSection.svelte';

	// 辅助函数：防止输入框事件冒泡触发全局快捷键 (如 Delete)
	function stopPropagation(e: Event) {
		e.stopPropagation();
	}
</script>

<div class="z-20 flex w-80 flex-col border-l border-neutral-800 bg-neutral-900 shadow-xl">
	<div class="flex items-center justify-between border-b border-neutral-800 bg-neutral-900 p-3">
		<h2 class="text-xs font-bold text-blue-400">PROPERTIES</h2>
	</div>

	<div class="flex-1 space-y-6 overflow-y-auto p-4">
		{#if editor.selectedNodeIds.length > 1}
			<div class="flex h-full flex-col items-center justify-center space-y-4 py-8 text-neutral-500">
				<div class="rounded bg-neutral-800 p-3">
					<Layers size={24} />
				</div>
				<span class="text-xs font-medium">{editor.selectedNodeIds.length} objects selected</span>
			</div>

			<AlignmentTools />
		{:else if editor.selectedNodeId}
			{#if editor.currentSlide.nodes.find((n) => n.id === editor.selectedNodeId)}
				{@const node = editor.currentSlide.nodes.find((n) => n.id === editor.selectedNodeId)!}

				<div class="space-y-6">
					<div class="flex items-center justify-between border-b border-neutral-800 pb-2">
						<span class="text-xs font-bold text-neutral-400">{node.type.toUpperCase()}</span>
						<button
							class="rounded p-1 transition-colors hover:bg-red-500/20 hover:text-red-400"
							onclick={() => editor.deleteNode(node.id)}
							title="Delete"
						>
							<Trash2 size={14} />
						</button>
					</div>

					<TransformSection {node} />

					<!-- Layer Management -->
					<div class="space-y-2">
						<h3 class="text-[10px] font-bold text-neutral-500 uppercase">Layer</h3>
						<div class="grid grid-cols-2 gap-2">
							<button
								class="flex items-center justify-center gap-2 rounded border border-neutral-700 bg-neutral-800 py-1 text-[10px] text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white"
								onclick={() => editor.bringToFront(node.id)}
								title="Bring to Front"
							>
								<ArrowUp size={12} /> Front
							</button>
							<button
								class="flex items-center justify-center gap-2 rounded border border-neutral-700 bg-neutral-800 py-1 text-[10px] text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white"
								onclick={() => editor.sendToBack(node.id)}
								title="Send to Back"
							>
								<ArrowDown size={12} /> Back
							</button>
						</div>
					</div>

					<StyleSection {node} />
				</div>
			{:else}
				<div class="flex h-full items-center justify-center text-xs text-neutral-500">
					Node not found
				</div>
			{/if}
		{:else}
			<!-- No Selection: Show Slide Properties -->
			<div class="space-y-6">
				<div class="border-b border-neutral-800 pb-2">
					<span class="text-xs font-bold text-neutral-400"
						>SLIDE {editor.currentSlideIndex + 1}</span
					>
				</div>

				<div class="space-y-4">
					<h3 class="text-[10px] font-bold text-neutral-500 uppercase">Canvas</h3>
					<div class="grid grid-cols-2 gap-2">
						<label class="flex cursor-text items-center gap-2">
							<span class="w-4 text-[10px] text-neutral-500">W</span>
							<input
								type="number"
								value={editor.project.width}
								oninput={(e) =>
									editor.updateProjectDimensions(
										Number(e.currentTarget.value),
										editor.project.height
									)}
								onchange={() => editor.snapshot()}
								class={INPUT_STYLE}
								onkeydown={stopPropagation}
							/>
						</label>
						<label class="flex cursor-text items-center gap-2">
							<span class="w-4 text-[10px] text-neutral-500">H</span>
							<input
								type="number"
								value={editor.project.height}
								oninput={(e) =>
									editor.updateProjectDimensions(
										editor.project.width,
										Number(e.currentTarget.value)
									)}
								onchange={() => editor.snapshot()}
								class={INPUT_STYLE}
								onkeydown={stopPropagation}
							/>
						</label>
					</div>

					<label class="group flex cursor-pointer items-center justify-between">
						<span class="text-xs text-neutral-400">Background</span>
						<div class="flex items-center gap-2">
							<input
								type="color"
								bind:value={editor.currentSlide.background}
								onchange={() => editor.snapshot()}
								class="h-5 w-8 cursor-pointer rounded border border-neutral-700 bg-transparent p-0"
							/>
							<span
								class="text-[10px] text-neutral-500 uppercase transition-colors group-hover:text-neutral-300"
							>
								{editor.currentSlide.background}
							</span>
						</div>
					</label>
				</div>

				<div class="pt-10 text-center">
					<p class="text-[10px] text-neutral-600">Select an element to edit properties</p>
				</div>
			</div>
		{/if}
	</div>
</div>
