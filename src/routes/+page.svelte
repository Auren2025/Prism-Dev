<script lang="ts">
	import { editor } from '$lib/store.svelte';
	import Canvas from '$lib/components/Canvas.svelte';
	// [新增] 键盘事件处理函数
	function handleKeydown(e: KeyboardEvent) {
		// 1. 安全检查：如果焦点在输入框里，不要触发删除
		if (
			document.activeElement?.tagName === 'INPUT' ||
			document.activeElement?.tagName === 'TEXTAREA'
		) {
			return;
		}

		// 2. 监听 Delete 或 Backspace 键
		if (e.key === 'Delete' || e.key === 'Backspace') {
			if (editor.selectedNodeId) {
				editor.deleteNode(editor.selectedNodeId);
			}
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="flex h-screen w-full overflow-hidden bg-neutral-900 font-mono text-white">
	<div class="relative min-w-0 flex-1 bg-black">
		<Canvas />

		<div
			class="pointer-events-none absolute top-4 left-4 rounded border border-white/10 bg-black/50 p-2 text-xs text-neutral-400"
		>
			Canvas: {editor.project.width} x {editor.project.height}
		</div>
	</div>

	<div class="z-10 flex w-80 flex-col border-l border-neutral-700 bg-neutral-800 shadow-xl">
		<div class="border-b border-neutral-700 bg-neutral-800/50 p-4">
			<h2 class="font-bold text-blue-400">Prism Inspector</h2>
		</div>

		<div class="flex-1 space-y-6 overflow-y-auto p-4">
			<button
				class="w-full rounded bg-blue-600 px-3 py-2 text-sm text-white shadow-lg shadow-blue-900/20 transition hover:bg-blue-500"
				onclick={() => editor.addRect()}
			>
				+ 添加测试矩形
			</button>

			<div class="space-y-4">
				{#each editor.currentSlide.nodes as node (node.id)}
					<div
						class="cursor-pointer rounded border p-3 transition-colors outline-none
            {editor.selectedNodeId === node.id
							? 'border-blue-500 bg-blue-900/20 shadow-[0_0_15px_rgba(59,130,246,0.15)]'
							: 'border-neutral-700 bg-neutral-900 hover:border-neutral-500'}"
						role="button"
						tabindex="0"
						onclick={() => editor.selectNode(node.id)}
						onkeydown={(e) => e.key === 'Enter' && editor.selectNode(node.id)}
					>
						<div class="mb-3 flex items-center justify-between border-b border-white/5 pb-2">
							<span class="rounded bg-blue-900/30 px-1.5 py-0.5 text-xs font-bold text-blue-300">
								{node.type.toUpperCase()}
							</span>
							<span class="font-mono text-[10px] text-neutral-500">#{node.id.slice(0, 4)}</span>
						</div>

						<div class="space-y-2.5">
							<div class="grid grid-cols-2 gap-2">
								<label class="flex cursor-text items-center gap-2">
									<span class="w-3 text-xs text-neutral-500">X</span>
									<input
										type="number"
										bind:value={node.x}
										class="w-full rounded border border-neutral-700 bg-neutral-800 px-1 py-1 text-xs transition-colors outline-none focus:border-blue-500"
									/>
								</label>
								<label class="flex cursor-text items-center gap-2">
									<span class="w-3 text-xs text-neutral-500">Y</span>
									<input
										type="number"
										bind:value={node.y}
										class="w-full rounded border border-neutral-700 bg-neutral-800 px-1 py-1 text-xs transition-colors outline-none focus:border-blue-500"
									/>
								</label>
							</div>

							{#if node.type === 'rect'}
								<div class="grid grid-cols-2 gap-2">
									<label class="flex cursor-text items-center gap-2">
										<span class="w-3 text-xs text-neutral-500">W</span>
										<input
											type="number"
											bind:value={node.width}
											class="w-full rounded border border-neutral-700 bg-neutral-800 px-1 py-1 text-xs transition-colors outline-none focus:border-blue-500"
										/>
									</label>
									<label class="flex cursor-text items-center gap-2">
										<span class="w-3 text-xs text-neutral-500">H</span>
										<input
											type="number"
											bind:value={node.height}
											class="w-full rounded border border-neutral-700 bg-neutral-800 px-1 py-1 text-xs transition-colors outline-none focus:border-blue-500"
										/>
									</label>
								</div>

								<label class="flex cursor-pointer items-center gap-2 pt-1">
									<span class="w-3 text-xs text-neutral-500">C</span>
									<div
										class="flex flex-1 items-center rounded border border-neutral-700 bg-neutral-800 p-0.5 px-1"
									>
										<input
											type="color"
											bind:value={node.fill}
											class="h-5 w-full cursor-pointer border-none bg-transparent p-0"
										/>
									</div>
								</label>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</div>
	</div>
</div>
