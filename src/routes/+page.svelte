<script lang="ts">
  import { editor } from '$lib/store.svelte';
  import Canvas from '$lib/components/Canvas.svelte';

  // [样式常量] 统一定义输入框样式，替代 @apply
  const INPUT_STYLE = "w-full rounded border border-neutral-700 bg-neutral-900 px-1 py-0.5 text-xs text-neutral-300 outline-none focus:border-blue-500 focus:bg-neutral-800 transition-colors";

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

<div class="flex h-screen w-full overflow-hidden bg-neutral-900 font-mono text-white selection:bg-blue-500/30">
  
  <div class="flex w-48 flex-col border-r border-neutral-800 bg-neutral-900 z-20">
    <div class="p-3 border-b border-neutral-800">
       <span class="text-xs font-bold text-neutral-400">SLIDES</span>
    </div>
    
    <div class="flex-1 overflow-y-auto p-3 space-y-3">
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
                <span class="absolute left-1 top-1 text-[10px] font-bold text-neutral-500">{i + 1}</span>
                
                <span class="text-[10px] text-neutral-600">
                    {slide.nodes.length} nodes
                </span>

                {#if editor.project.slides.length > 1}
                    <button 
                        class="absolute -right-2 -top-2 hidden h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white shadow-md group-hover:flex hover:bg-red-600"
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
            class="flex aspect-video w-full items-center justify-center rounded border border-dashed border-neutral-700 text-neutral-500 hover:border-neutral-500 hover:bg-neutral-800 hover:text-neutral-300 transition-all outline-none"
            onclick={() => editor.addSlide()}
        >
            <span class="text-2xl">+</span>
        </button>
    </div>
  </div>

  <div class="relative flex-1 min-w-0 bg-black flex flex-col">
    <div class="flex-1 relative">
        <Canvas />
    </div>

    <div class="h-6 bg-neutral-800 border-t border-neutral-700 flex items-center justify-between px-3 text-[10px] text-neutral-400 select-none">
        <span>{editor.project.width} x {editor.project.height}</span>
        <span>Slide {editor.currentSlideIndex + 1} of {editor.project.slides.length}</span>
    </div>
  </div>

  <div class="flex w-80 flex-col border-l border-neutral-800 bg-neutral-900 z-20 shadow-xl">
    <div class="border-b border-neutral-800 bg-neutral-900 p-3">
      <h2 class="text-xs font-bold text-blue-400">PROPERTIES</h2>
    </div>

    <div class="flex-1 overflow-y-auto p-4 space-y-6">
      
      <button
        class="w-full rounded bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-lg shadow-blue-900/20 transition hover:bg-blue-500 hover:translate-y-[-1px] active:translate-y-0 outline-none"
        onclick={() => editor.addRect()}
      >
        + Add Rectangle
      </button>

      <div class="space-y-3">
        {#each editor.currentSlide.nodes as node (node.id)}
          <div
            class="rounded border p-3 transition-all cursor-pointer outline-none
            {editor.selectedNodeId === node.id 
                ? 'bg-blue-900/20 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.15)]' 
                : 'bg-neutral-800/50 border-neutral-700 hover:border-neutral-500'}"
            role="button"
            tabindex="0"
            onclick={() => editor.selectNode(node.id)}
            onkeydown={(e) => e.key === 'Enter' && editor.selectNode(node.id)}
          >
            <div class="mb-3 flex items-center justify-between border-b border-white/5 pb-2">
              <div class="flex items-center gap-2">
                  <span class="rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-bold text-blue-300">
                    {node.type.toUpperCase()}
                  </span>
                  <span class="text-[10px] text-neutral-600">#{node.id.slice(0, 4)}</span>
              </div>
              
              <button 
                class="text-neutral-600 hover:text-red-400 text-xs px-1 py-0.5 rounded transition-colors"
                onclick={(e) => {
                    e.stopPropagation(); 
                    editor.deleteNode(node.id);
                }}
              >✕</button>
            </div>

            <div class="space-y-2">
              <div class="grid grid-cols-2 gap-2">
                <label class="flex cursor-text items-center gap-2">
                  <span class="w-3 text-xs text-neutral-500">X</span>
                  <input type="number" bind:value={node.x} class={INPUT_STYLE} />
                </label>
                <label class="flex cursor-text items-center gap-2">
                  <span class="w-3 text-xs text-neutral-500">Y</span>
                  <input type="number" bind:value={node.y} class={INPUT_STYLE} />
                </label>
              </div>

              {#if node.type === 'rect'}
                <div class="grid grid-cols-2 gap-2">
                  <label class="flex cursor-text items-center gap-2">
                    <span class="w-3 text-xs text-neutral-500">W</span>
                    <input type="number" bind:value={node.width} class={INPUT_STYLE} />
                  </label>
                  <label class="flex cursor-text items-center gap-2">
                    <span class="w-3 text-xs text-neutral-500">H</span>
                    <input type="number" bind:value={node.height} class={INPUT_STYLE} />
                  </label>
                </div>
                <label class="flex cursor-pointer items-center gap-2 pt-1">
                  <span class="w-3 text-xs text-neutral-500">C</span>
                  <input type="color" bind:value={node.fill} class="h-4 w-full cursor-pointer bg-transparent rounded" />
                </label>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>
</div>