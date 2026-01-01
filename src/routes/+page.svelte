<script lang="ts">
	import { editor } from '$lib/store.svelte';
	import Canvas from '$lib/components/Canvas.svelte';
	import Toolbar from '$lib/components/Toolbar.svelte';

	// [样式常量] 统一定义输入框样式，替代 @apply
	const INPUT_STYLE =
		'w-full rounded border border-neutral-700 bg-neutral-900 px-1 py-0.5 text-xs text-neutral-300 outline-none focus:border-blue-500 focus:bg-neutral-800 transition-colors';

	// [键盘事件] 全局监听 Delete 键删除物体
	function handleKeydown(e: KeyboardEvent) {
		if (
			document.activeElement?.tagName === 'INPUT' ||
			document.activeElement?.tagName === 'TEXTAREA'
		) {
			return;
		}

		if (e.key === 'Delete' || e.key === 'Backspace') {
			if (editor.selectedNodeId) {
				editor.deleteNode(editor.selectedNodeId);
			}
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<Toolbar />

<div
	class="flex h-screen w-full overflow-hidden bg-neutral-900 font-mono text-white selection:bg-blue-500/30"
>
	<div class="z-20 flex w-48 flex-col border-r border-neutral-800 bg-neutral-900">
		<div class="border-b border-neutral-800 p-3">
			<span class="text-xs font-bold text-neutral-400">SLIDES</span>
		</div>

		<div class="flex-1 space-y-3 overflow-y-auto p-3">
			{#each editor.project.slides as slide, i (slide.id)}
				<div
					class="group relative flex aspect-video w-full cursor-pointer flex-col items-center justify-center rounded border-2 transition-all outline-none
                {editor.currentSlideIndex === i
						? 'border-blue-500 bg-neutral-800 ring-2 ring-blue-500/20'
						: 'border-neutral-700 bg-black hover:border-neutral-500'}"
					role="button"
					tabindex="0"
					onclick={() => editor.selectSlide(i)}
					onkeydown={(e) => e.key === 'Enter' && editor.selectSlide(i)}
				>
					<span class="absolute top-1 left-1 text-[10px] font-bold text-neutral-500">{i + 1}</span>

					<span class="text-[10px] text-neutral-600">
						{slide.nodes.length} nodes
					</span>

					{#if editor.project.slides.length > 1}
						<button
							class="absolute -top-2 -right-2 hidden h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white shadow-md group-hover:flex hover:bg-red-600"
							onclick={(e) => {
								e.stopPropagation();
								editor.deleteSlide(i);
							}}
						>
							×
						</button>
					{/if}
				</div>
			{/each}

			<button
				class="flex aspect-video w-full items-center justify-center rounded border border-dashed border-neutral-700 text-neutral-500 transition-all outline-none hover:border-neutral-500 hover:bg-neutral-800 hover:text-neutral-300"
				onclick={() => editor.addSlide()}
			>
				<span class="text-2xl">+</span>
			</button>
		</div>
	</div>

	<div class="relative flex min-w-0 flex-1 flex-col bg-black">
		<div class="relative flex-1">
			<Canvas />
		</div>

		<div
			class="flex h-6 items-center justify-between border-t border-neutral-700 bg-neutral-800 px-3 text-[10px] text-neutral-400 select-none"
		>
			<span>{editor.project.width} x {editor.project.height}</span>
			<span>Slide {editor.currentSlideIndex + 1} of {editor.project.slides.length}</span>
		</div>
	</div>

	<div class="z-20 flex w-80 flex-col border-l border-neutral-800 bg-neutral-900 shadow-xl">
		<div class="border-b border-neutral-800 bg-neutral-900 p-3">
			<h2 class="text-xs font-bold text-blue-400">PROPERTIES</h2>
		</div>

		<div class="flex-1 space-y-6 overflow-y-auto p-4">
			{#if editor.selectedNodeId}
				{#if editor.currentSlide.nodes.find((n) => n.id === editor.selectedNodeId)}
					{@const node = editor.currentSlide.nodes.find((n) => n.id === editor.selectedNodeId)!}

					<div class="space-y-4">
						<div class="flex items-center justify-between border-b border-neutral-800 pb-2">
							<span class="text-xs font-bold text-neutral-400">{node.type.toUpperCase()}</span>
							<button
								class="rounded p-1 hover:bg-red-500/20 hover:text-red-400"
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

						<div class="space-y-3">
							<!-- Common Layout Props -->
							<div class="space-y-2">
								<h3 class="text-[10px] font-bold text-neutral-500">LAYOUT</h3>
								<div class="grid grid-cols-2 gap-2">
									<label class="flex cursor-text items-center gap-2">
										<span class="w-4 text-[10px] text-neutral-500">X</span>
										<input type="number" bind:value={node.x} class={INPUT_STYLE} />
									</label>
									<label class="flex cursor-text items-center gap-2">
										<span class="w-4 text-[10px] text-neutral-500">Y</span>
										<input type="number" bind:value={node.y} class={INPUT_STYLE} />
									</label>
								</div>
								{#if node.type === 'rect' || node.type === 'circle'}
									<div class="grid grid-cols-2 gap-2">
										<label class="flex cursor-text items-center gap-2">
											<span class="w-4 text-[10px] text-neutral-500">W</span>
											<input type="number" bind:value={node.width} class={INPUT_STYLE} />
										</label>
										<label class="flex cursor-text items-center gap-2">
											<span class="w-4 text-[10px] text-neutral-500">H</span>
											<input type="number" bind:value={node.height} class={INPUT_STYLE} />
										</label>
									</div>
								{/if}
								<div class="grid grid-cols-2 gap-2">
									<label class="flex cursor-text items-center gap-2">
										<span class="w-4 text-[10px] text-neutral-500">R</span>
										<input type="number" bind:value={node.rotation} class={INPUT_STYLE} />
									</label>
									<label class="flex cursor-text items-center gap-2">
										<span class="w-4 text-[10px] text-neutral-500">O</span>
										<input
											type="number"
											bind:value={node.opacity}
											class={INPUT_STYLE}
											step="0.1"
											min="0"
											max="1"
										/>
									</label>
								</div>
							</div>

							<!-- Style Props -->
							<div class="space-y-2">
								<h3 class="text-[10px] font-bold text-neutral-500">STYLE</h3>
								{#if node.type !== 'text'}
									<label class="flex items-center justify-between">
										<span class="text-xs text-neutral-400">Fill</span>
										<div class="flex items-center gap-2">
											<input
												type="color"
												bind:value={node.fill}
												class="h-5 w-8 cursor-pointer rounded border border-neutral-700 bg-transparent p-0"
											/>
											<span class="text-[10px] text-neutral-500">{node.fill}</span>
										</div>
									</label>
								{/if}

								{#if node.type === 'rect'}
									<label class="flex items-center justify-between">
										<span class="text-xs text-neutral-400">Radius</span>
										<input
											type="number"
											bind:value={node.cornerRadius}
											class="{INPUT_STYLE} w-16 text-right"
										/>
									</label>
								{/if}
							</div>

							<!-- Text Props -->
							{#if node.type === 'text'}
								<div class="space-y-2">
									<h3 class="text-[10px] font-bold text-neutral-500">TYPOGRAPHY</h3>
									<textarea
										bind:value={node.content}
										class="{INPUT_STYLE} h-20 resize-none font-sans"
										placeholder="Text content"
									></textarea>
									<div class="grid grid-cols-2 gap-2">
										<label class="flex items-center gap-2">
											<span class="text-[10px] text-neutral-500">Size</span>
											<input type="number" bind:value={node.fontSize} class={INPUT_STYLE} />
										</label>
										<label class="flex items-center gap-2">
											<span class="text-[10px] text-neutral-500">Color</span>
											<input
												type="color"
												bind:value={node.fill}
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
						<label class="flex items-center justify-between">
							<span class="text-xs text-neutral-400">Background</span>
							<div class="flex items-center gap-2">
								<input
									type="color"
									bind:value={editor.currentSlide.background}
									class="h-5 w-8 cursor-pointer rounded border border-neutral-700 bg-transparent p-0"
								/>
								<span class="text-[10px] text-neutral-500">{editor.currentSlide.background}</span>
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
</div>
