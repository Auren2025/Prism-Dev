<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import * as PIXI from 'pixi.js';
	import { editor } from '$lib/store.svelte';

	let container: HTMLDivElement;
	let app: PIXI.Application;

	// 视图账本
	const viewMap = new Map<string, PIXI.Container>();

	// --- 舞台结构 ---
	// slideContainer (总舞台)
	//   ├── bgLayer (背景层) -> 放 bgGraphic
	//   └── nodeLayer (内容层) -> 放 rect, text 等
	let slideContainer: PIXI.Container;
	let bgLayer: PIXI.Container;
	let nodeLayer: PIXI.Container;

	let bgGraphic: PIXI.Graphics;

	// --- 拖拽状态 ---
	let isDragging = false;
	let dragTargetId: string | null = null;
	let dragOffset = { x: 0, y: 0 };

	// --- 状态标记 ---
	// 标记 PixiAPP 是否初始化完成，解决 Svelte $effect 在 onMount(async) 完成前就运行导致渲染丢失的问题
	let ready = $state(false);

	// --- 自动布局计算 ---
	function updateLayout() {
		if (!app || !slideContainer || !bgGraphic) return;

		const screenW = container.clientWidth;
		const screenH = container.clientHeight;
		// 保护：如果容器大小为0（比如刚加载），不执行计算
		if (screenW === 0 || screenH === 0) return;

		const projectW = editor.project.width;
		const projectH = editor.project.height;
		const padding = 40;

		// 1. 计算缩放
		const scale = Math.min((screenW - padding * 2) / projectW, (screenH - padding * 2) / projectH);

		// 2. 应用缩放和居中
		slideContainer.scale.set(scale);
		slideContainer.x = (screenW - projectW * scale) / 2;
		slideContainer.y = (screenH - projectH * scale) / 2;

		// 3. 重画背景
		bgGraphic.clear();

		// 阴影
		bgGraphic.rect(-4, -4, projectW + 8, projectH + 8);
		bgGraphic.fill({ color: 0x000000, alpha: 0.3 });

		// 纸张本体
		bgGraphic.rect(0, 0, projectW, projectH);
		bgGraphic.fill(editor.currentSlide.background);
	}

	onMount(async () => {
		app = new PIXI.Application();
		await app.init({
			resizeTo: container,
			background: '#1a1b1e', // 整个工作台的背景
			antialias: true,
			resolution: window.devicePixelRatio || 1,
			autoDensity: true
		});
		container.appendChild(app.canvas);

		// [关键结构改造] 物理分层，绝对稳健
		slideContainer = new PIXI.Container();
		app.stage.addChild(slideContainer);

		// 1. 底层：背景层
		bgLayer = new PIXI.Container();
		slideContainer.addChild(bgLayer);

		// 2. 顶层：内容层
		nodeLayer = new PIXI.Container();
		// 开启内容层的排序 (让物体之间可以调节前后，比如 rect A 在 rect B 上面)
		nodeLayer.sortableChildren = true;
		slideContainer.addChild(nodeLayer);

		// 初始化背景对象
		bgGraphic = new PIXI.Graphics();
		bgLayer.addChild(bgGraphic); // 把背景画在底层容器里

		// 启用交互
		app.stage.eventMode = 'static';
		app.stage.hitArea = app.screen;

		app.stage.on('pointerdown', (e) => {
			// 点击舞台或背景层时取消选中
			if (
				e.target === app.stage ||
				e.target === slideContainer ||
				e.target === bgLayer ||
				e.target === bgGraphic
			) {
				// [New] 如果当前有工具选中，则在点击处创建物体
				if (editor.activeTool !== 'select') {
					// 转换坐标
					const localPos = nodeLayer.toLocal(e.global);

					if (editor.activeTool === 'rect') {
						editor.addRect(localPos.x, localPos.y);
					} else if (editor.activeTool === 'circle') {
						editor.addCircle(localPos.x, localPos.y);
					} else if (editor.activeTool === 'text') {
						editor.addText(localPos.x, localPos.y);
					}
				} else {
					editor.selectNode(null);
				}
			}
		});

		const resizeObserver = new ResizeObserver(() => {
			app.resize();
			updateLayout();
		});
		resizeObserver.observe(container);

		// 初始布局
		updateLayout();

		// [Fix] 标记为就绪，触发 $effect 进行首帧渲染
		ready = true;
	});

	function onWindowPointerMove(e: PointerEvent) {
		if (!isDragging || !dragTargetId || !slideContainer) return;

		// [Fix] 必须先将 Window 坐标转换为 Canvas 内部坐标
		// 因为 e.clientX/Y 是相对于视口的，而 Pixi 默认认为传入 toLocal 的 global 点是相对于 Stage(Canvas) 左上角的
		const rect = container.getBoundingClientRect();
		const canvasX = e.clientX - rect.left;
		const canvasY = e.clientY - rect.top;

		// 使用 nodeLayer 将 Canvas 坐标 (Stage Global) 转换为层级内部坐标
		const localPoint = nodeLayer.toLocal({ x: canvasX, y: canvasY });

		const newX = localPoint.x - dragOffset.x;
		const newY = localPoint.y - dragOffset.y;

		editor.updateNode(dragTargetId, { x: newX, y: newY });
	}

	function onWindowPointerUp() {
		isDragging = false;
		dragTargetId = null;
	}

	$effect(() => {
		// 依赖 ready 状态，确保 app 初始化后再执行
		if (!ready || !app || !slideContainer || !nodeLayer) return;

		updateLayout();

		const nodes = editor.currentSlide.nodes;
		const currentIds = new Set(nodes.map((n) => n.id));

		// Cleanup
		for (const [id, view] of viewMap) {
			if (!currentIds.has(id)) {
				nodeLayer.removeChild(view); // 从内容层移除
				view.destroy();
				viewMap.delete(id);
			}
		}

		// Render & Update
		nodes.forEach((node) => {
			let view = viewMap.get(node.id);
			const isSelected = editor.selectedNodeId === node.id;

			if (!view) {
				if (node.type === 'rect') {
					view = new PIXI.Graphics();
				} else if (node.type === 'circle') {
					view = new PIXI.Graphics();
				} else if (node.type === 'text') {
					view = new PIXI.Text({ text: '', style: { fontFamily: 'Inter, sans-serif' } });
				} else {
					view = new PIXI.Container();
				}

				view.eventMode = 'static';
				view.cursor = 'pointer';

				view.on('pointerdown', (e) => {
					// 如果当前是 select 模式，才允许拖拽选中
					if (editor.activeTool === 'select') {
						editor.selectNode(node.id);
						isDragging = true;
						dragTargetId = node.id;

						// 获取相对于父容器 (nodeLayer) 的坐标
						const localPos = e.getLocalPosition(view!.parent!);
						dragOffset.x = localPos.x - node.x;
						dragOffset.y = localPos.y - node.y;

						e.stopPropagation();
					}
					// 如果是创建模式，不做处理，让事件冒泡到 stage 触发创建
				});

				// [关键] 必须添加到内容层 nodeLayer
				nodeLayer.addChild(view);
				viewMap.set(node.id, view);
			}

			if (node.type === 'rect' && view instanceof PIXI.Graphics) {
				view.clear();
				view.roundRect(0, 0, node.width, node.height, node.cornerRadius);
				view.fill(node.fill);
				if (isSelected) {
					view.stroke({ width: 2 / slideContainer.scale.x, color: '#ffffff' });
				}
				view.pivot.set(node.width / 2, node.height / 2);
			} else if (node.type === 'circle' && view instanceof PIXI.Graphics) {
				view.clear();
				view.ellipse(0, 0, node.width / 2, node.height / 2);
				view.fill(node.fill);
				if (isSelected) {
					view.stroke({ width: 2 / slideContainer.scale.x, color: '#ffffff' });
				}
				// 既然 ellipse 是从 0,0 画的，无需额外 pivot，本身就是中心
			} else if (node.type === 'text' && view instanceof PIXI.Text) {
				view.text = node.content;
				view.style.fontSize = node.fontSize;
				view.style.fill = node.fill;
				view.anchor.set(0.5, 0.5); // 居中
				if (isSelected) {
					view.style.dropShadow = {
						color: '#ffffff',
						blur: 4,
						distance: 0,
						alpha: 1,
						angle: Math.PI / 6
					};
				} else {
					// @ts-ignore
					view.style.dropShadow = null;
				}
			}

			const offsetX = node.type === 'text' ? view.width / 2 : node.width / 2;
			const offsetY = node.type === 'text' ? view.height / 2 : node.height / 2;

			view.position.set(node.x + offsetX, node.y + offsetY);
			view.rotation = (node.rotation * Math.PI) / 180;
			view.scale.set(node.scaleX, node.scaleY);
			view.alpha = node.opacity;
			view.visible = node.visible;
			view.zIndex = node.zIndex; // 这里依然保留 zIndex，用于控制物体之间的遮挡（比如 红色方块遮住蓝色方块）
		});
	});

	onDestroy(() => {
		app?.destroy(true, { children: true });
	});
</script>

<svelte:window onpointermove={onWindowPointerMove} onpointerup={onWindowPointerUp} />

<div bind:this={container} class="h-full w-full touch-none overflow-hidden bg-[#1a1b1e]"></div>
