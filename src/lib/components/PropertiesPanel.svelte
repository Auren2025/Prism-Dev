<script lang="ts">
	import { editor } from '$lib/store.svelte';
	import { INPUT_STYLE } from '$lib/constants';
	import { ArrowUp, ArrowDown } from '@lucide/svelte';

	// 辅助函数：防止输入框事件冒泡触发全局快捷键 (如 Delete)
	function stopPropagation(e: Event) {
		e.stopPropagation();
	}
</script>

<div class="z-20 flex w-80 flex-col border-l border-neutral-800 bg-neutral-900 shadow-xl">
	<div class="flex items-center justify-between border-b border-neutral-800 bg-neutral-900 p-3">
		<h2 class="text-xs font-bold text-blue-400">PROPERTIES</h2>
		<!-- Undo/Redo Indicators or simple status could go here -->
	</div>

	<div class="flex-1 space-y-6 overflow-y-auto p-4">
		{#if editor.selectedNodeId}
			{#if editor.currentSlide.nodes.find((n) => n.id === editor.selectedNodeId)}
				{@const node = editor.currentSlide.nodes.find((n) => n.id === editor.selectedNodeId)!}

				<div class="space-y-4">
					<div class="flex items-center justify-between border-b border-neutral-800 pb-2">
						<span class="text-xs font-bold text-neutral-400">{node.type.toUpperCase()}</span>
						<div class="flex gap-1">
							<!-- Delete Button -->
							<button
								class="rounded p-1 transition-colors hover:bg-red-500/20 hover:text-red-400"
								onclick={() => editor.deleteNode(node.id)}
								title="Delete"
							>
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="14"
									height="14"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
									><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path
										d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"
									/></svg
								>
							</button>
						</div>
					</div>

					<div class="space-y-3">
						<!-- Common Layout Props -->
						<div class="space-y-2">
							<h3 class="text-[10px] font-bold text-neutral-500">LAYOUT</h3>
							<div class="grid grid-cols-2 gap-2">
								<label class="flex cursor-text items-center gap-2">
									<span class="w-4 text-[10px] text-neutral-500">X</span>
									<input
										type="number"
										value={node.x}
										oninput={(e) =>
											editor.updateNode(node.id, { x: Number(e.currentTarget.value) })}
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
										oninput={(e) =>
											editor.updateNode(node.id, { y: Number(e.currentTarget.value) })}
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
											oninput={(e) =>
												editor.updateNode(node.id, { width: Number(e.currentTarget.value) })}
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
											oninput={(e) =>
												editor.updateNode(node.id, { height: Number(e.currentTarget.value) })}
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
										oninput={(e) =>
											editor.updateNode(node.id, { rotation: Number(e.currentTarget.value) })}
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
										oninput={(e) =>
											editor.updateNode(node.id, { opacity: Number(e.currentTarget.value) })}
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

						<!-- Layer Management -->
						<div class="space-y-2">
							<h3 class="text-[10px] font-bold text-neutral-500">LAYER</h3>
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

						<!-- Style Props -->
						<div class="space-y-2">
							<h3 class="text-[10px] font-bold text-neutral-500">STYLE</h3>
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
											>{node.fill}</span
										>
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
								<h3 class="text-[10px] font-bold text-neutral-500">TYPOGRAPHY</h3>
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
											oninput={(e) =>
												editor.updateNode(node.id, { fontSize: Number(e.currentTarget.value) })}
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
				</div>
			{:else}
				<div class="flex h-full items-center justify-center text-xs text-neutral-500">
					Node not found
				</div>
			{/if}
		{:else}
			<!-- No Selection: Show Slide Properties -->
			<div class="space-y-4">
				<div class="border-b border-neutral-800 pb-2">
					<span class="text-xs font-bold text-neutral-400"
						>SLIDE {editor.currentSlideIndex + 1}</span
					>
				</div>
				<div class="space-y-2">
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
								>{editor.currentSlide.background}</span
							>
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
