<script lang="ts">
	import { MousePointer2, Type, Square, Circle, Undo2, Redo2 } from '@lucide/svelte';
	import { editor } from '$lib/store.svelte';

	// 工具定义
	const tools = [
		{ id: 'select', icon: MousePointer2, label: 'Select' },
		{ id: 'text', icon: Type, label: 'Text' },
		{ id: 'rect', icon: Square, label: 'Rectangle' },
		{ id: 'circle', icon: Circle, label: 'Circle' }
	] as const;

	function handleClick(toolId: typeof editor.activeTool) {
		editor.setActiveTool(toolId);
	}
</script>

<div
	class="fixed top-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-neutral-700/50 bg-neutral-800/80 p-1.5 shadow-xl backdrop-blur-md"
>
	{#each tools as tool}
		<button
			class="relative flex h-9 w-9 items-center justify-center rounded-lg transition-all
      {editor.activeTool === tool.id
				? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20'
				: 'text-neutral-400 hover:bg-white/10 hover:text-neutral-200'}"
			onclick={() => handleClick(tool.id)}
			title={tool.label}
		>
			<tool.icon size={18} strokeWidth={2.5} />
		</button>
	{/each}

	<!-- 分割线 -->
	<div class="mx-1 h-5 w-px bg-neutral-700"></div>

	<button
		class="relative flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-neutral-200"
		onclick={() => editor.undo()}
		title="Undo (Ctrl+Z)"
	>
		<Undo2 size={18} strokeWidth={2.5} />
	</button>
	<button
		class="relative flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-neutral-200"
		onclick={() => editor.redo()}
		title="Redo (Ctrl+Y)"
	>
		<Redo2 size={18} strokeWidth={2.5} />
	</button>
</div>
