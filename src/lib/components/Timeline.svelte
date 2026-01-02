<script lang="ts">
	import { editor } from '$lib/store.svelte';
	import { Play, Pause, Repeat } from '@lucide/svelte';
	import { onDestroy } from 'svelte';

	let timelineContainer: HTMLDivElement;
	let timelineTrack: HTMLDivElement;
	let isDragging = false;
	let animationFrameId: number | null = null;

	// 时间轴配置
	const pixelsPerSecond = 100; // 每秒对应的像素数
	const minDuration = 1; // 最小时长（秒）
	const maxDuration = 10; // 最大时长（秒）

	// 计算时间轴宽度
	const timelineWidth = $derived(editor.duration * pixelsPerSecond);

	// 计算播放头位置（像素）
	const playheadX = $derived(
		editor.duration > 0 ? (editor.playheadPosition / editor.duration) * timelineWidth : 0
	);

	// 生成时间标记
	const timeMarkers = $derived(Array.from({ length: Math.ceil(editor.duration) + 1 }, (_, i) => i));

	// 播放动画循环
	function animate() {
		if (!editor.isPlaying) return;

		editor.currentTime += 0.016; // 约 60fps

		if (editor.currentTime >= editor.duration) {
			if (editor.isLooping) {
				editor.currentTime = 0;
				editor.playheadPosition = 0;
			} else {
				editor.isPlaying = false;
				editor.currentTime = editor.duration;
				editor.playheadPosition = editor.duration;
			}
		} else {
			editor.playheadPosition = editor.currentTime;
		}

		animationFrameId = requestAnimationFrame(animate);
	}

	// 监听播放状态
	$effect(() => {
		if (editor.isPlaying) {
			animationFrameId = requestAnimationFrame(animate);
		} else {
			if (animationFrameId) {
				cancelAnimationFrame(animationFrameId);
				animationFrameId = null;
			}
		}
	});

	// 处理时间轴点击
	function handleTimelineClick(e: MouseEvent) {
		if (!timelineTrack || isDragging) return;
		const rect = timelineTrack.getBoundingClientRect();
		const x = e.clientX - rect.left;
		const time = Math.max(0, Math.min(x / pixelsPerSecond, editor.duration));
		editor.setPlayheadPosition(time);
	}

	// 处理播放头拖拽
	function handlePlayheadMouseDown(e: MouseEvent) {
		e.preventDefault();
		e.stopPropagation();
		isDragging = true;

		function handleMouseMove(e: MouseEvent) {
			if (!isDragging || !timelineTrack) return;
			const rect = timelineTrack.getBoundingClientRect();
			const x = e.clientX - rect.left;
			const time = Math.max(0, Math.min(x / pixelsPerSecond, editor.duration));
			editor.setPlayheadPosition(time);
		}

		function handleMouseUp() {
			isDragging = false;
			document.removeEventListener('mousemove', handleMouseMove);
			document.removeEventListener('mouseup', handleMouseUp);
		}

		document.addEventListener('mousemove', handleMouseMove);
		document.addEventListener('mouseup', handleMouseUp);
	}

	// 获取当前幻灯片的所有节点（用于显示轨道）
	const currentSlide = $derived(editor.project.slides[editor.currentSlideIndex]);
	const nodes = $derived(currentSlide?.nodes || []);

	// 格式化时间显示
	function formatTime(seconds: number): string {
		const s = Math.floor(seconds);
		const ms = Math.floor((seconds - s) * 100);
		return `${s}.${ms.toString().padStart(2, '0')}`;
	}

	// --- 动画条交互逻辑 ---

	function handleAnimMouseDown(e: MouseEvent, nodeId: string, anim: any) {
		e.stopPropagation();
		editor.selectNode(nodeId);
		editor.selectedAnimationId = anim.id;

		const startX = e.clientX;
		const originalStartTime = anim.startTime;

		function onMouseMove(e: MouseEvent) {
			const deltaX = e.clientX - startX;
			const deltaTime = deltaX / pixelsPerSecond;
			const newStartTime = Math.max(0, originalStartTime + deltaTime);
			editor.updateAnimation(nodeId, anim.id, { startTime: newStartTime });
		}

		function onMouseUp() {
			window.removeEventListener('mousemove', onMouseMove);
			window.removeEventListener('mouseup', onMouseUp);
			editor.snapshot();
		}

		window.addEventListener('mousemove', onMouseMove);
		window.addEventListener('mouseup', onMouseUp);
	}

	function handleResizeMouseDown(e: MouseEvent, nodeId: string, anim: any) {
		e.stopPropagation();
		const startX = e.clientX;
		const originalDuration = anim.duration;

		function onMouseMove(e: MouseEvent) {
			const deltaX = e.clientX - startX;
			const deltaTime = deltaX / pixelsPerSecond;
			const newDuration = Math.max(0.1, originalDuration + deltaTime);
			editor.updateAnimation(nodeId, anim.id, { duration: newDuration });
		}

		function onMouseUp() {
			window.removeEventListener('mousemove', onMouseMove);
			window.removeEventListener('mouseup', onMouseUp);
			editor.snapshot();
		}

		window.addEventListener('mousemove', onMouseMove);
		window.addEventListener('mouseup', onMouseUp);
	}

	onDestroy(() => {
		if (animationFrameId) {
			cancelAnimationFrame(animationFrameId);
		}
	});
</script>

<div
	class="flex h-56 flex-shrink-0 flex-col border-t border-neutral-800 bg-neutral-900 text-white"
	bind:this={timelineContainer}
>
	<!-- 时间轴控制栏 -->
	<div
		class="flex h-10 items-center justify-between border-b border-neutral-800 bg-neutral-800/50 px-3"
	>
		<div class="flex items-center gap-2">
			<button
				class="flex h-7 w-7 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white"
				onclick={() => editor.togglePlay()}
			>
				{#if editor.isPlaying}
					<Pause size={14} />
				{:else}
					<Play size={14} />
				{/if}
			</button>

			<button
				class="flex h-7 w-7 items-center justify-center rounded text-neutral-400 transition-colors hover:bg-neutral-700 hover:text-white
				{editor.isLooping ? 'bg-blue-500/20 text-blue-400' : ''}"
				onclick={() => editor.toggleLoop()}
			>
				<Repeat size={14} />
			</button>

			<div class="ml-4 font-mono text-xs text-neutral-400">
				{formatTime(editor.playheadPosition)}s / {formatTime(editor.duration)}s
			</div>
		</div>

		<div class="flex items-center gap-2">
			<span class="text-[10px] text-neutral-500">Duration</span>
			<input
				type="number"
				class="w-12 rounded border border-neutral-700 bg-transparent px-1 text-[10px] outline-none focus:border-blue-500"
				value={editor.duration}
				onchange={(e) => editor.setDuration(parseFloat(e.currentTarget.value))}
			/>
		</div>
	</div>

	<!-- 时间轴主体 -->
	<div class="timeline-scrollbar relative flex-1 overflow-auto">
		<!-- 背景网格（秒标记） -->
		<div
			class="pointer-events-none absolute top-0 bottom-0"
			style="width: {timelineWidth}px; min-width: 100%"
		>
			{#each timeMarkers as marker}
				<div
					class="absolute top-0 h-full border-l border-neutral-800/50"
					style="left: {marker * pixelsPerSecond}px"
				>
					<span class="absolute top-0 left-1 text-[9px] text-neutral-600">{marker}s</span>
				</div>
			{/each}
		</div>

		<!-- 轨道列表 -->
		<div
			class="relative"
			style="width: {timelineWidth}px; min-width: 100%"
			bind:this={timelineTrack}
		>
			{#each nodes as node (node.id)}
				<div class="group flex border-b border-neutral-800/50 hover:bg-neutral-800/20">
					<!-- 左侧元素信息 -->
					<button
						class="sticky left-0 z-20 flex h-8 w-40 flex-shrink-0 items-center gap-2 border-r border-neutral-800 bg-neutral-900 px-3 text-left transition-colors group-hover:bg-neutral-800/50"
						class:bg-blue-900={editor.selectedNodeIds.includes(node.id)}
						onclick={() => editor.selectNode(node.id)}
					>
						<div
							class="h-2 w-2 flex-shrink-0 rounded-full {node.type === 'rect'
								? 'bg-blue-500'
								: node.type === 'circle'
									? 'bg-red-500'
									: 'bg-green-500'}"
						></div>
						<span class="truncate text-[10px] text-neutral-400">
							{node.type}
						</span>
					</button>

					<!-- 右侧动画条区域 -->
					<div class="relative h-8 flex-1">
						{#each node.animations || [] as anim (anim.id)}
							<div
								class="absolute top-1 bottom-1 flex cursor-grab items-center rounded border border-blue-500/50 bg-blue-600/40 px-2 transition-colors active:cursor-grabbing
								{editor.selectedAnimationId === anim.id
									? 'bg-blue-500 ring-1 ring-white/50'
									: 'hover:bg-blue-500/60'}"
								style="left: {anim.startTime * pixelsPerSecond}px; width: {anim.duration *
									pixelsPerSecond}px;"
								onclick={(e) => {
									e.stopPropagation();
									editor.selectedAnimationId = anim.id;
									editor.selectNode(node.id);
								}}
								onmousedown={(e) => handleAnimMouseDown(e, node.id, anim)}
								onkeydown={(e) => {
									if (e.key === 'Enter' || e.key === ' ') {
										e.preventDefault();
										editor.selectedAnimationId = anim.id;
										editor.selectNode(node.id);
									}
								}}
								role="button"
								tabindex="0"
							>
								<span class="truncate text-[9px] font-bold text-white uppercase select-none">
									{anim.type.split('-')[0]}
								</span>

								<!-- Resize Handle -->
								<div
									class="absolute top-0 right-0 bottom-0 w-1.5 cursor-ew-resize hover:bg-white/30"
									onmousedown={(e) => handleResizeMouseDown(e, node.id, anim)}
									onkeydown={(e) => {
										// Resize handle is primarily a mouse interaction,
										// but we add the handler to satisfy a11y if it has a role
										if (e.key === 'Enter' || e.key === ' ') {
											e.preventDefault();
										}
									}}
									role="button"
									tabindex="0"
									aria-label="Resize animation"
								></div>
							</div>
						{/each}
					</div>
				</div>
			{/each}

			{#if nodes.length === 0}
				<div class="flex h-32 items-center justify-center p-8 text-center text-xs text-neutral-600">
					No objects on this slide. Add some to see animation tracks.
				</div>
			{/if}
		</div>

		<!-- 播放头 -->
		<div
			class="pointer-events-none absolute top-0 bottom-0 z-30 w-[1px] bg-red-500"
			style="left: {playheadX + 160}px"
		>
			<div class="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-red-500"></div>
			<div
				class="pointer-events-auto absolute inset-y-0 -left-4 w-8 cursor-col-resize"
				onmousedown={handlePlayheadMouseDown}
				onkeydown={(e) => {
					if (e.key === 'ArrowLeft') {
						editor.setPlayheadPosition(Math.max(0, editor.playheadPosition - 0.1));
					} else if (e.key === 'ArrowRight') {
						editor.setPlayheadPosition(Math.min(editor.duration, editor.playheadPosition + 0.1));
					}
				}}
				role="button"
				tabindex="0"
				aria-label="Seek playhead"
			></div>
		</div>
	</div>
</div>

<style>
	/* 自定义滚动条样式 */
	:global(.timeline-scrollbar) {
		scrollbar-width: thin;
		scrollbar-color: #404040 #1a1a1a;
	}

	:global(.timeline-scrollbar::-webkit-scrollbar) {
		height: 8px;
		width: 8px;
	}

	:global(.timeline-scrollbar::-webkit-scrollbar-track) {
		background: #1a1a1a;
	}

	:global(.timeline-scrollbar::-webkit-scrollbar-thumb) {
		background: #404040;
		border-radius: 4px;
	}

	:global(.timeline-scrollbar::-webkit-scrollbar-thumb:hover) {
		background: #525252;
	}
</style>
