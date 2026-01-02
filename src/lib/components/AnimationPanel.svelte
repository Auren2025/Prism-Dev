<script lang="ts">
	import { editor } from '$lib/store.svelte';
	import { Trash2, Search, X } from '@lucide/svelte';
	import type { PrismAnimation } from '$lib/schema';
	import { ANIMATION_PRESETS, type AnimationPreset } from '$lib/constants';

	// 获取选中的节点
	const selectedNode = $derived(
		editor.selectedNodeIds.length === 1 ? editor.findNodeById(editor.selectedNodeIds[0]) : null
	);
	const animations = $derived(selectedNode?.animations || []);

	// 获取正在编辑的动画
	const selectedAnim = $derived(
		animations.find((a: PrismAnimation) => a.id === editor.selectedAnimationId)
	);

	let activeTab = $state<'in' | 'out' | 'custom'>('in');
	let searchQuery = $state('');

	const easeTypes = [
		'linear',
		'ease-in',
		'ease-out',
		'ease-in-out',
		'back-in',
		'back-out',
		'elastic-in',
		'elastic-out'
	];

	// 按类别分组的预设
	const filteredPresets = $derived(
		ANIMATION_PRESETS.filter(
			(p) => p.group === activeTab && p.label.toLowerCase().includes(searchQuery.toLowerCase())
		)
	);

	const categories = $derived([...new Set(filteredPresets.map((p) => p.category))]);

	function handleAddAnim(preset: AnimationPreset) {
		if (selectedNode) {
			editor.addAnimation(selectedNode.id, preset.type, preset.settings);
		}
	}

	function handleRemoveAnim(animId: string) {
		if (selectedNode) {
			editor.removeAnimation(selectedNode.id, animId);
			if (editor.selectedAnimationId === animId) {
				editor.selectedAnimationId = null;
			}
		}
	}

	function updateAnim(props: Partial<PrismAnimation>) {
		if (selectedNode && editor.selectedAnimationId) {
			editor.updateAnimation(selectedNode.id, editor.selectedAnimationId, props);
		}
	}
</script>

<div class="flex h-full flex-col bg-[#1e1e1e] text-white">
	<!-- Tab Header -->
	<div class="flex border-b border-neutral-800">
		{#each ['in', 'out', 'custom'] as tab}
			<button
				class="flex-1 py-3 text-[10px] font-bold tracking-widest uppercase transition-colors
                {activeTab === tab
					? 'bg-[#7c3aed] text-white'
					: 'text-neutral-500 hover:text-neutral-300'}"
				onclick={() => (activeTab = tab as any)}
			>
				{tab}
			</button>
		{/each}
	</div>

	<div class="flex flex-1 flex-col overflow-hidden">
		{#if !selectedNode}
			<div class="flex flex-1 items-center justify-center p-8 text-center text-xs text-neutral-500">
				Select an object on the canvas to add animations.
			</div>
		{:else}
			<!-- Search Bar -->
			<div class="relative border-b border-neutral-800 p-2">
				<div
					class="flex items-center rounded-md bg-neutral-900 px-2 py-1.5 focus-within:ring-1 focus-within:ring-purple-500"
				>
					<Search size={14} class="text-neutral-500" />
					<input
						type="text"
						placeholder="Search animations..."
						class="ml-2 w-full bg-transparent text-xs outline-none"
						bind:value={searchQuery}
					/>
					{#if searchQuery}
						<button onclick={() => (searchQuery = '')} class="text-neutral-500 hover:text-white">
							<X size={14} />
						</button>
					{/if}
				</div>
			</div>

			<!-- Preset Grid -->
			<div class="scrollbar-hide flex-1 overflow-y-auto p-4">
				{#each categories as category}
					<div class="mb-6">
						<h3 class="mb-3 text-sm font-semibold text-white">{category}</h3>
						<div class="grid grid-cols-2 gap-3">
							{#each filteredPresets.filter((p) => p.category === category) as preset}
								<button
									class="group flex flex-col items-center gap-2"
									onclick={() => handleAddAnim(preset)}
								>
									<div
										class="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-[#2a2a2a] transition-all group-hover:ring-2 group-hover:ring-purple-500 hover:bg-[#333] active:scale-95"
									>
										<!-- Animation Preview/Icon -->
										<div
											class="flex flex-col items-center opacity-50 transition-opacity group-hover:opacity-100"
										>
											<div
												class="mb-1 flex h-6 items-center overflow-hidden rounded-full bg-neutral-700 px-2"
											>
												<div
													class="mr-1.5 h-3 w-3 rounded-full border border-pink-500 bg-pink-500/20"
												></div>
												<span class="text-[8px] text-neutral-300">jitter.video</span>
											</div>
										</div>
									</div>
									<span
										class="text-[10px] text-neutral-400 transition-colors group-hover:text-white"
									>
										{preset.label}
									</span>
								</button>
							{/each}
						</div>
					</div>
				{/each}
			</div>

			<!-- Active Animations List -->
			{#if animations.length > 0}
				<div class="border-t border-neutral-800 bg-black/20 p-4">
					<h3 class="mb-3 text-[10px] font-bold tracking-wider text-neutral-500 uppercase">
						Applied
					</h3>
					<div class="space-y-2">
						{#each animations as anim (anim.id)}
							<div
								class="flex items-center justify-between rounded p-2 text-xs transition-colors
                                {editor.selectedAnimationId === anim.id
									? 'bg-purple-600/20 ring-1 ring-purple-500'
									: 'bg-neutral-800/50 hover:bg-neutral-800'}"
								onclick={() => (editor.selectedAnimationId = anim.id)}
								role="button"
								tabindex="0"
								onkeydown={(e) => e.key === 'Enter' && (editor.selectedAnimationId = anim.id)}
							>
								<span class="capitalize">{anim.type.replace('-', ' ')}</span>
								<button
									class="text-neutral-500 hover:text-red-400"
									onclick={(e) => {
										e.stopPropagation();
										handleRemoveAnim(anim.id);
									}}
								>
									<Trash2 size={12} />
								</button>
							</div>
						{/each}
					</div>
				</div>
			{/if}

			<!-- Properties Editor -->
			{#if selectedAnim}
				<div class="max-h-60 overflow-y-auto border-t border-neutral-800 p-4">
					<h3 class="mb-4 text-[10px] font-bold tracking-wider text-neutral-500 uppercase">
						Properties
					</h3>

					<div class="space-y-4">
						<!-- Timing -->
						<div class="grid grid-cols-2 gap-4">
							<div class="space-y-1">
								<label for="startTime" class="text-[10px] text-neutral-400">Start (s)</label>
								<input
									id="startTime"
									type="number"
									step="0.1"
									class="w-full rounded bg-neutral-900 p-1.5 text-xs outline-none focus:ring-1 focus:ring-purple-500"
									value={selectedAnim.startTime}
									onchange={(e) => updateAnim({ startTime: parseFloat(e.currentTarget.value) })}
								/>
							</div>
							<div class="space-y-1">
								<label for="duration" class="text-[10px] text-neutral-400">Duration (s)</label>
								<input
									id="duration"
									type="number"
									step="0.1"
									class="w-full rounded bg-neutral-900 p-1.5 text-xs outline-none focus:ring-1 focus:ring-purple-500"
									value={selectedAnim.duration}
									onchange={(e) => updateAnim({ duration: parseFloat(e.currentTarget.value) })}
								/>
							</div>
						</div>

						<!-- Easing -->
						<div class="space-y-1">
							<label for="easing" class="text-[10px] text-neutral-400">Easing</label>
							<select
								id="easing"
								class="w-full rounded bg-neutral-900 p-1.5 text-xs outline-none focus:ring-1 focus:ring-purple-500"
								value={selectedAnim.easing}
								onchange={(e) => updateAnim({ easing: e.currentTarget.value as any })}
							>
								{#each easeTypes as e}
									<option value={e}>{e}</option>
								{/each}
							</select>
						</div>

						<!-- Specific Settings -->
						{#if selectedAnim.type.includes('slide')}
							<div class="space-y-1">
								<label for="direction" class="text-[10px] text-neutral-400">Direction</label>
								<select
									id="direction"
									class="w-full rounded bg-neutral-900 p-1.5 text-xs outline-none focus:ring-1 focus:ring-purple-500"
									value={selectedAnim.settings.direction || 'left'}
									onchange={(e) =>
										updateAnim({
											settings: { ...selectedAnim.settings, direction: e.currentTarget.value }
										})}
								>
									<option value="left">Left</option>
									<option value="right">Right</option>
									<option value="top">Top</option>
									<option value="bottom">Bottom</option>
								</select>
							</div>
						{/if}
					</div>
				</div>
			{/if}
		{/if}
	</div>
</div>

<style>
	.scrollbar-hide::-webkit-scrollbar {
		display: none;
	}
	.scrollbar-hide {
		-ms-overflow-style: none;
		scrollbar-width: none;
	}
</style>
