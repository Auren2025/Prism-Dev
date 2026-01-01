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
		{#if editor.selectedNodeIds.length > 1}
			<div class="flex h-full flex-col items-center justify-center space-y-2 text-neutral-500">
				<div class="rounded bg-neutral-800 p-2">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="24"
						height="24"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						class="lucide lucide-layers"
						><path
							d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"
						/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" /><path
							d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"
						/></svg
					>
				</div>
				<span class="text-xs">{editor.selectedNodeIds.length} objects selected</span>
			</div>

			<!-- Alignment Tools -->
			<div class="w-full space-y-4 pt-4">
				<div class="space-y-2">
					<h3 class="text-[10px] font-bold text-neutral-500">ALIGN</h3>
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

				{#if editor.selectedNodeIds.length >= 3}
					<div class="space-y-2">
						<h3 class="text-[10px] font-bold text-neutral-500">DISTRIBUTE</h3>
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
		{:else if editor.selectedNodeId}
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
				<div class="space-y-4 border-b border-neutral-800 pb-4">
					<div class="flex items-center justify-between">
						<span class="text-xs font-bold text-neutral-400">CANVAS</span>
					</div>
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
