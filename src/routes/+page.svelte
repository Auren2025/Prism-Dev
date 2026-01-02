<script lang="ts">
	import { editor } from '$lib/store.svelte';
	import Canvas from '$lib/components/Canvas.svelte';
	import Toolbar from '$lib/components/Toolbar.svelte';
	import PropertiesPanel from '$lib/components/PropertiesPanel.svelte';
	import ObjectListPanel from '$lib/components/ObjectListPanel.svelte';
	import Timeline from '$lib/components/Timeline.svelte';

	// [键盘事件] 全局监听 Delete 键删除物体
	// 监听 Undo(Ctrl+Z) / Redo(Ctrl+Y / Ctrl+Shift+Z)
	function handleKeydown(e: KeyboardEvent) {
		if (
			document.activeElement?.tagName === 'INPUT' ||
			document.activeElement?.tagName === 'TEXTAREA'
		) {
			return;
		}

		if (e.key === 'Delete' || e.key === 'Backspace') {
			if (editor.selectedNodeIds.length > 0) {
				editor.deleteSelectedNodes();
			}
		}

		// Undo / Redo
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
			e.preventDefault();
			if (e.shiftKey) {
				editor.redo();
			} else {
				editor.undo();
			}
		}
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
			e.preventDefault();
			editor.redo();
		}
	}
	import AnimationPanel from '$lib/components/AnimationPanel.svelte';
</script>

<svelte:window onkeydown={handleKeydown} />

<Toolbar />

<div
	class="fixed top-2 left-1/2 z-50 flex -translate-x-1/2 gap-1 rounded-full border border-white/10 bg-neutral-800/80 p-1 shadow-2xl backdrop-blur-lg"
>
	<button
		class="rounded-full px-4 py-1.5 text-xs font-bold transition-all
		{editor.viewMode === 'design'
			? 'bg-blue-600 text-white shadow-lg'
			: 'text-neutral-400 hover:bg-white/5 hover:text-white'}"
		onclick={() => editor.setViewMode('design')}
	>
		Design
	</button>
	<button
		class="rounded-full px-4 py-1.5 text-xs font-bold transition-all
		{editor.viewMode === 'animate'
			? 'bg-blue-600 text-white shadow-lg'
			: 'text-neutral-400 hover:bg-white/5 hover:text-white'}"
		onclick={() => editor.setViewMode('animate')}
	>
		Animate
	</button>
</div>

<div
	class="flex h-screen w-full flex-col overflow-hidden bg-neutral-900 font-mono text-white selection:bg-blue-500/30"
>
	<!-- Main Content Area (Sidebars + Canvas) -->
	<div class="flex min-h-0 flex-1">
		<!-- Left Sidebar: Slides -->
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
						<span class="absolute top-1 left-1 text-[10px] font-bold text-neutral-500">{i + 1}</span
						>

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

		<!-- Center: Canvas -->
		<div class="relative flex min-w-0 flex-1 flex-col bg-black">
			<div class="relative flex-1">
				<Canvas />
				<!-- Floating List Panel -->
				<ObjectListPanel />
			</div>

			<div
				class="flex h-6 items-center justify-between border-t border-neutral-700 bg-neutral-800 px-3 text-[10px] text-neutral-400 select-none"
			>
				<span>{editor.project.width} x {editor.project.height}</span>
				<span>Slide {editor.currentSlideIndex + 1} of {editor.project.slides.length}</span>
			</div>
		</div>

		<!-- Right Sidebar: Properties / Animation -->
		{#if editor.viewMode === 'design'}
			<PropertiesPanel />
		{:else}
			<div class="z-20 w-72 border-l border-neutral-800 bg-neutral-900">
				<AnimationPanel />
			</div>
		{/if}
	</div>

	<!-- Bottom: Timeline -->
	{#if editor.viewMode === 'animate'}
		<Timeline />
	{/if}
</div>
