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
	//   ├── nodeLayer (内容层) -> 放 rect, text 等
	//   └── transformerLayer (变换控制层) -> 放 选中框, 缩放手柄
	let slideContainer: PIXI.Container;
	let bgLayer: PIXI.Container;
	let nodeLayer: PIXI.Container;
	let transformerLayer: PIXI.Container;

	let bgGraphic: PIXI.Graphics;
	let transformerGraphic: PIXI.Graphics;
	let marqueeGraphic: PIXI.Graphics; // 框选矩形

	// --- 拖拽 / 变换 状态 ---
	const DragMode = {
		None: 0,
		Move: 1, // 移动物体
		Resize: 2, // 缩放物体
		Rotate: 3, // 旋转物体
		Marquee: 4 // 框选
	} as const;

	type DragMode = (typeof DragMode)[keyof typeof DragMode];

	let dragMode: DragMode = DragMode.None;
	let dragTargetId: string | null = null;

	// 记录拖拽开始时的数据
	let dragStartPos = { x: 0, y: 0 }; // 鼠标在 slideContainer 坐标系下的位置
	// Map<NodeId, Snapshot>
	let startNodeStates = new Map<
		string,
		{ x: number; y: number; width: number; height: number; rotation: number }
	>();

	// 如果是缩放，记录当前操作的是哪个手柄
	let activeHandle: string | null = null;

	// 鼠标样式映射
	const cursorMap: Record<string, string> = {
		default: 'default',
		move: 'move',
		nw: 'nwse-resize',
		n: 'ns-resize',
		ne: 'nesw-resize',
		e: 'ew-resize',
		se: 'nwse-resize',
		s: 'ns-resize',
		sw: 'nesw-resize',
		w: 'ew-resize',
		rotate:
			"url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' class='lucide lucide-rotate-cw'><path d='M21 12a9 9 0 1 1-9-9c-2.52 0-4.93 1-6.74 2.74L2.1 8'/><path d='M2.1 8h6V2'/></svg>\") 12 12, auto" // 自定义旋转图标 (可选)
	};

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
		const padding = 100; // 增加 padding 留出操作空间

		// 1. 计算缩放
		const scale = Math.min((screenW - padding * 2) / projectW, (screenH - padding * 2) / projectH);

		// 2. 应用缩放和居中
		// slideContainer.scale.set(scale);
		// 这里有个小坑，如果直接缩放 slideContainer，transformerLayer 里的手柄也会被跟着缩放，变很大或很小
		// 暂时先这样，理想情况是 transformerLayer 的手柄大小保持屏幕像素恒定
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

	// 绘制 Transformer (选中框 + 手柄)
	function updateTransformer() {
		if (!transformerGraphic) return;
		transformerGraphic.clear();

		const selectedIds = editor.selectedNodeIds;
		if (selectedIds.length === 0) return;

		// 颜色定义
		const colors = {
			border: 0x3b82f6,
			handleFill: 0xffffff,
			handleStroke: 0x3b82f6
		};
		const handleSize = 8 / slideContainer.scale.x;
		const borderSize = 2 / slideContainer.scale.x;

		// --- Case A: Single Selection (Handles + Rotate) ---
		if (selectedIds.length === 1) {
			const nodeId = selectedIds[0];
			const node = editor.currentSlide.nodes.find((n) => n.id === nodeId);
			if (!node) return;

			const view = viewMap.get(node.id);
			if (!view) return;

			// 设置 transformerGraphic 的变换矩阵与物体一致
			transformerGraphic.position.copyFrom(view.position);
			transformerGraphic.rotation = view.rotation;

			let baseW = 0;
			let baseH = 0;

			if (node.type === 'text') {
				baseW = view.width / Math.abs(view.scale.x || 1);
				baseH = view.height / Math.abs(view.scale.y || 1);
			} else {
				baseW = node.width;
				baseH = node.height;
			}

			const w = baseW * node.scaleX;
			const h = baseH * node.scaleY;

			const localLeft = -w / 2;
			const localTop = -h / 2;
			const localRight = w / 2;
			const localBottom = h / 2;

			// 画边框
			transformerGraphic.rect(localLeft, localTop, w, h);
			transformerGraphic.stroke({ width: borderSize, color: colors.border });

			// 手柄定义
			const handles = [
				{ x: localLeft, y: localTop, cursor: 'nw-resize', id: 'nw' },
				{ x: 0, y: localTop, cursor: 'n-resize', id: 'n' },
				{ x: localRight, y: localTop, cursor: 'ne-resize', id: 'ne' },
				{ x: localRight, y: 0, cursor: 'e-resize', id: 'e' },
				{ x: localRight, y: localBottom, cursor: 'se-resize', id: 'se' },
				{ x: 0, y: localBottom, cursor: 's-resize', id: 's' },
				{ x: localLeft, y: localBottom, cursor: 'sw-resize', id: 'sw' },
				{ x: localLeft, y: 0, cursor: 'w-resize', id: 'w' },
				{ x: 0, y: localTop - 20 / slideContainer.scale.x, cursor: 'pointer', id: 'rotate' }
			];

			handles.forEach((h) => {
				if (h.id === 'rotate') {
					transformerGraphic.moveTo(0, localTop);
					transformerGraphic.lineTo(0, h.y);
					transformerGraphic.stroke({ width: 1 / slideContainer.scale.x, color: colors.border });
					transformerGraphic.circle(h.x, h.y, handleSize / 1.5);
				} else {
					transformerGraphic.rect(
						h.x - handleSize / 2,
						h.y - handleSize / 2,
						handleSize,
						handleSize
					);
				}
				transformerGraphic.fill(colors.handleFill);
				transformerGraphic.stroke({
					width: 1 / slideContainer.scale.x,
					color: colors.handleStroke
				});
			});
		}
		// --- Case B: Multiple Selection (Bounding Box only) ---
		else {
			// 计算所有选中物体的 AABB (Axis Aligned Bounding Box) 在 slideContainer 坐标系下
			// 注意：这里是 Parent 坐标系，不是 Local 坐标系
			// 所以 transformerGraphic 需要重置 transform
			transformerGraphic.position.set(0, 0);
			transformerGraphic.rotation = 0;
			transformerGraphic.scale.set(1, 1);

			let minX = Infinity,
				minY = Infinity,
				maxX = -Infinity,
				maxY = -Infinity;

			selectedIds.forEach((id) => {
				const node = editor.currentSlide.nodes.find((n) => n.id === id);
				if (!node) return;
				const view = viewMap.get(id);
				if (!view) return;

				// 获取物体在 container 下的 bounds
				// view.getBounds() 返回的是 Global bounds (Screen space)
				// 我们需要 Local bounds within slideContainer
				// view.getLocalBounds() 是自身的 local (0,0, w,h)

				// PIXI 很方便：view.getBounds(skipUpdate, rect) -> Screen
				// 我们用 toLocal 来转换 bounding box 的 4 个角?
				// 或者更简单：view.getBounds() 然后 slideContainer.toLocal(rect)?

				// 这里的 view 已经在 slideContainer.nodeLayer 里。
				// bounds of view relative to slideContainer:
				// const bounds = view.getBounds(false, new PIXI.Rectangle());
				// 上面是 Global。

				// 手动计算 AABB 比较可靠 (既然我们有 geometry)
				// 考虑旋转比较麻烦。
				// Pixi Way:
				const bounds = view.getBounds(true); // true = skip update transform? No.
				// getBounds() always returns global bounds unless we use a custom matrix?
				// Actually view.getBounds() returns bounds in "target" space? No, usually global.

				// Let's use `view.toGlobal` then `slideContainer.toLocal`.
				// 略显麻烦。
				// 简便方法：view.getLocalBounds() 拿到 local rect -> transform to slideContainer space.

				// 1. Get Local Rect
				// 对于 Text/Rect: (0, 0, w, h) based on anchor/pivot?
				// Rect pivot is center. Local bounds: (-w/2, -h/2, w/2, h/2).
				// We need to map these 4 corners to slideContainer space.

				const localBounds = view.getLocalBounds(); // PIXI.Rectangle
				const tl = slideContainer.toLocal(
					view.toGlobal(new PIXI.Point(localBounds.x, localBounds.y))
				);
				const tr = slideContainer.toLocal(
					view.toGlobal(new PIXI.Point(localBounds.x + localBounds.width, localBounds.y))
				);
				const br = slideContainer.toLocal(
					view.toGlobal(
						new PIXI.Point(localBounds.x + localBounds.width, localBounds.y + localBounds.height)
					)
				);
				const bl = slideContainer.toLocal(
					view.toGlobal(new PIXI.Point(localBounds.x, localBounds.y + localBounds.height))
				);

				const xs = [tl.x, tr.x, br.x, bl.x];
				const ys = [tl.y, tr.y, br.y, bl.y];

				minX = Math.min(minX, ...xs);
				maxX = Math.max(maxX, ...xs);
				minY = Math.min(minY, ...ys);
				maxY = Math.max(maxY, ...ys);
			});

			if (minX !== Infinity) {
				const w = maxX - minX;
				const h = maxY - minY;

				transformerGraphic.rect(minX, minY, w, h);
				transformerGraphic.stroke({ width: borderSize, color: colors.border });
			}
		}
	}

	function getHandleAtLocalPoint(
		localPoint: { x: number; y: number },
		width: number,
		height: number
	): string | null {
		// Only enable handles for single selection (for now)
		if (editor.selectedNodeIds.length !== 1) return null;

		const handleSize = 10 / slideContainer.scale.x; // 点击容差
		const halfW = width / 2;
		const halfH = height / 2;

		const check = (x: number, y: number) =>
			Math.abs(localPoint.x - x) < handleSize && Math.abs(localPoint.y - y) < handleSize;

		if (check(-halfW, -halfH)) return 'nw';
		if (check(halfW, -halfH)) return 'ne';
		if (check(halfW, halfH)) return 'se';
		if (check(-halfW, halfH)) return 'sw';
		if (check(0, -halfH)) return 'n';
		if (check(halfW, 0)) return 'e';
		if (check(0, halfH)) return 's';
		if (check(-halfW, 0)) return 'w';
		if (check(0, -halfH - 20 / slideContainer.scale.x)) return 'rotate';

		return null;
	}

	onMount(async () => {
		app = new PIXI.Application();
		await app.init({
			resizeTo: container,
			background: '#1a1b1e',
			antialias: true,
			resolution: window.devicePixelRatio || 1,
			autoDensity: true
		});
		container.appendChild(app.canvas);

		// [结构]
		slideContainer = new PIXI.Container();
		app.stage.addChild(slideContainer);

		bgLayer = new PIXI.Container();
		slideContainer.addChild(bgLayer);

		nodeLayer = new PIXI.Container();
		nodeLayer.sortableChildren = true;
		slideContainer.addChild(nodeLayer);

		transformerLayer = new PIXI.Container();
		slideContainer.addChild(transformerLayer);

		// 背景
		bgGraphic = new PIXI.Graphics();
		bgLayer.addChild(bgGraphic);

		// 辅助线层 (放在 Transformer 下面，Node 上面 ?)
		// 其实辅助线应该在最上层
		const guidesLayer = new PIXI.Container();
		slideContainer.addChild(guidesLayer);

		guidesGraphic = new PIXI.Graphics();
		guidesLayer.addChild(guidesGraphic);

		// Transformer 图形
		transformerGraphic = new PIXI.Graphics();
		transformerLayer.addChild(transformerGraphic);

		// 框选矩形 (放在最上层)
		marqueeGraphic = new PIXI.Graphics();
		slideContainer.addChild(marqueeGraphic);

		// 启用交互
		app.stage.eventMode = 'static';
		app.stage.hitArea = app.screen;

		// --- 交互事件 ---

		app.stage.on('pointerdown', (e) => {
			const globalPos = e.global; // 屏幕/Canvas 坐标

			// 1. 如果正在使用工具 (Create Mode)
			if (editor.activeTool !== 'select') {
				if (
					e.target === app.stage ||
					e.target === slideContainer ||
					e.target === bgLayer ||
					e.target === bgGraphic
				) {
					const localPos = nodeLayer.toLocal(globalPos);
					if (editor.activeTool === 'rect') editor.addRect(localPos.x, localPos.y);
					else if (editor.activeTool === 'circle') editor.addCircle(localPos.x, localPos.y);
					else if (editor.activeTool === 'text') editor.addText(localPos.x, localPos.y);
				}
				return;
			}

			// 2. Select Mode
			// 先检查是否点中了 Transformer 的手柄
			if (editor.selectedNodeIds.length === 1) {
				// Handles only for single selection
				const nodeId = editor.selectedNodeIds[0];
				const node = editor.currentSlide.nodes.find((n) => n.id === nodeId);
				if (node) {
					const view = viewMap.get(node.id);
					let w = 0,
						h = 0;
					if (node.type === 'text' && view) {
						w = view.width;
						h = view.height;
					} else {
						w = node.width * node.scaleX;
						h = node.height * node.scaleY;
					}

					// 将 globalPos 转到 transformerGraphic 的局部坐标系 (即物体的局部坐标系)
					const localPos = transformerGraphic.toLocal(globalPos);
					const handle = getHandleAtLocalPoint(localPos, w, h);

					if (handle) {
						// 命中手柄 -> 进入 Resize/Rotate 模式
						editor.selectNode(node.id); // 保持选中
						dragMode = handle === 'rotate' ? DragMode.Rotate : DragMode.Resize;
						activeHandle = handle;
						dragTargetId = node.id;

						// 记录初始状态
						dragStartPos = slideContainer.toLocal(globalPos);
						startNodeStates.clear();
						startNodeStates.set(node.id, {
							...node,
							width: node.width ?? 0,
							height: node.height ?? 0
						});

						e.stopPropagation();
						return;
					}
				}
			}

			// 3. 检查是否点中了物体 (Hit Test)
			// Pixi 的交互事件是 bubble 的。如果我们给每个 node view 绑定了 pointerdown，那个就会先触发。
			// 但这里是在 stage 上的全局监听，作为 fallback。
			// 如果事件 target 是舞台本身，说明点到了空地 -> 开始框选
			if (
				e.target === app.stage ||
				e.target === slideContainer ||
				e.target === bgLayer ||
				e.target === bgGraphic
			) {
				// 开始框选模式
				dragMode = DragMode.Marquee;
				dragStartPos = slideContainer.toLocal(globalPos);

				// 如果没有按 Shift，先清空选择
				if (!e.shiftKey && !e.ctrlKey) {
					editor.selectNode(null);
				}
			}
		});

		app.stage.on('pointermove', (e) => {
			// 更新光标样式
			const globalPos = e.global;
			if (editor.selectedNodeIds.length === 1) {
				const nodeId = editor.selectedNodeIds[0];
				const node = editor.currentSlide.nodes.find((n) => n.id === nodeId);
				if (node) {
					// 检查手柄 hover
					const view = viewMap.get(node.id);
					let w = 0,
						h = 0;
					if (node.type === 'text' && view) {
						w = view.width;
						h = view.height;
					} else {
						w = node.width * node.scaleX;
						h = node.height * node.scaleY;
					}

					const localPos = transformerGraphic.toLocal(globalPos);
					const handle = getHandleAtLocalPoint(localPos, w, h);
					if (handle) {
						app.canvas.style.cursor = cursorMap[handle] || 'default';
					} else {
						// 检查是否 hover 在物体上
						// 这里简单处理：如果没有 hover 手柄，恢复默认，或者由物体自身的事件控制
						app.canvas.style.cursor = 'default';
					}
				}
			} else {
				app.canvas.style.cursor = 'default';
			}
		});

		const resizeObserver = new ResizeObserver(() => {
			app.resize();
			updateLayout();
		});
		resizeObserver.observe(container);

		updateLayout();
		ready = true;
	});

	// --- 辅助线 / 吸附逻辑 ---
	import { SnapManager } from '$lib/canvas/SnapManager';
	const snapManager = new SnapManager(5);
	let guidesGraphic: PIXI.Graphics;

	// --- 核心变换逻辑 ---

	function onWindowPointerMove(e: PointerEvent) {
		if (dragMode === DragMode.None || !slideContainer) return;

		// 转换到 slideContainer 坐标系 (稳健)
		const rect = container.getBoundingClientRect();
		const canvasX = e.clientX - rect.left;
		const canvasY = e.clientY - rect.top;
		const currentPos = slideContainer.toLocal(new PIXI.Point(canvasX, canvasY));

		// 框选模式：绘制选择矩形
		if (dragMode === DragMode.Marquee) {
			if (marqueeGraphic) {
				marqueeGraphic.clear();

				const x = Math.min(dragStartPos.x, currentPos.x);
				const y = Math.min(dragStartPos.y, currentPos.y);
				const w = Math.abs(currentPos.x - dragStartPos.x);
				const h = Math.abs(currentPos.y - dragStartPos.y);

				// 绘制半透明填充
				marqueeGraphic.rect(x, y, w, h);
				marqueeGraphic.fill({ color: 0x3b82f6, alpha: 0.1 });
				marqueeGraphic.stroke({ width: 1 / slideContainer.scale.x, color: 0x3b82f6 });
			}
			return;
		}

		// 其他模式需要 dragTargetId
		if (!dragTargetId) return;

		const deltaX = currentPos.x - dragStartPos.x;
		const deltaY = currentPos.y - dragStartPos.y;

		if (dragMode === DragMode.Move) {
			// 移动模式 + 吸附 (使用 SnapManager)

			const primaryState = startNodeStates.get(dragTargetId);
			if (!primaryState) return;

			// 1. Calculate raw new position for PRIMARY node
			let rawX = primaryState.x + deltaX;
			let rawY = primaryState.y + deltaY;
			const w = primaryState.width;
			const h = primaryState.height;

			// 2. Ask SnapManager to snap it
			const result = snapManager.snap(rawX, rawY, w, h);

			// 3. Calculate Final Delta based on Snap
			const finalDeltaX = result.x - primaryState.x;
			const finalDeltaY = result.y - primaryState.y;

			// 4. Update ALL selected nodes
			editor.selectedNodeIds.forEach((id) => {
				const state = startNodeStates.get(id);
				if (state) {
					editor.updateNode(id, { x: state.x + finalDeltaX, y: state.y + finalDeltaY });
				}
			});

			// 4. Draw Guides
			if (guidesGraphic) {
				guidesGraphic.clear();
				if (result.guides.length > 0) {
					// Use specific color for guides (e.g., magenta for smart guides)
					const guideColor = 0xff00ff;
					const projectH = editor.project.height;
					const projectW = editor.project.width;

					result.guides.forEach((g) => {
						guidesGraphic.beginPath();
						if (g.type === 'v') {
							// Vertical line through the whole canvas height
							guidesGraphic.moveTo(g.pos, -500); // Draw well beyond project bounds
							guidesGraphic.lineTo(g.pos, projectH + 500);
						} else {
							// Horizontal line
							guidesGraphic.moveTo(-500, g.pos);
							guidesGraphic.lineTo(projectW + 500, g.pos);
						}
						guidesGraphic.stroke({ width: 1 / slideContainer.scale.x, color: guideColor });
					});
				}
			}
		} else if (dragMode === DragMode.Resize && activeHandle) {
			// 缩放模式
			// 这是一个复杂的几何问题，特别是考虑到旋转。
			// 简化版：先假设没有旋转，或者只在局部坐标系计算。

			// 实际上，Keynote/Figma 允许旋转后缩放。
			// 算法思路：
			// 1. 将鼠标当前位置转换到物体的"未旋转"坐标系 (即以物体中心为原点，与物体轴对齐的坐标系)
			//    其实就是 transformerGraphic.toLocal (已经处理了旋转和位置)

			// 但我们需要的是相对于"变换中心"的增量。
			// 简单点：我们直接在物体的父容器 (nodeLayer/slideContainer) 坐标系下计算，利用几何关系。

			// 这里为了快速实现且不出错，我们先实现"无旋转"或"轴对齐"的缩放。
			// 如果有旋转，decomposed resize 是很有挑战的。
			// 既然我们有 PIXI，我们可以利用 PIXI 的 transform 矩阵来简化计算吗？
			// 最稳健的方法：
			// 1. 计算鼠标相对于物体中心的偏移 (rotated)
			// 2. 反旋转这个偏移，得到 local Delta

			// 鼠标的世界增量 -> 局部增量 (rotated back)
			const primaryState = startNodeStates.get(dragTargetId!) || {
				x: 0,
				y: 0,
				width: 0,
				height: 0,
				rotation: 0
			};

			const rad = primaryState.rotation * (Math.PI / 180);
			const cos = Math.cos(-rad); // 反向旋转
			const sin = Math.sin(-rad);

			// 鼠标的世界增量 -> 局部增量 (rotated back)
			const localDeltaX = deltaX * cos - deltaY * sin;
			const localDeltaY = deltaX * sin + deltaY * cos;

			let newX = primaryState.x;
			let newY = primaryState.y;
			let newW = primaryState.width;
			let newH = primaryState.height;

			// 根据手柄调整
			// 注意：width/height 指的是"原始尺寸"，scaleX/scaleY 才是缩放。
			// 这里我们为了简单，假设 scaleX/Y 始终为 1 (或者将其 merge 进 width/height)
			// 实际上 PrismNode 有 scaleX/scaleY。我们这里直接修改 width/height 更直观？
			// 还是修改 scale？Figma 是修改 width/height。
			// 让我们修改 width/height，保持 scale=1 (除非是作为 group 缩放)。
			// 实际上，如果已经有 scale，应该保持 scale 不变，修改 fundamental width?
			// 或者，修改 scale? 修改 scale 更容易实现无损缩放。
			// 但 UI 上展示的是 W/H。
			// 让我们修改 width/height，保持 scale 不变。

			// 增量计算
			let dW = 0;
			let dH = 0;

			// X 轴
			if (activeHandle.includes('e')) dW = localDeltaX;
			else if (activeHandle.includes('w')) dW = -localDeltaX;

			// Y 轴
			if (activeHandle.includes('s')) dH = localDeltaY;
			else if (activeHandle.includes('n')) dH = -localDeltaY;

			// 计算新的宽高
			// TODO: 限制最小宽高
			const currentW = Math.max(10, primaryState.width + dW);
			const currentH = Math.max(10, primaryState.height + dH);

			// 计算中心点位移
			// 如果是拖拽右边 (e)，宽度增加了 dW。中心点应该向右移动 dW/2 (在局部轴上)
			// 如果是拖拽左边 (w)，宽度增加了 -localDeltaX (假设 delta positive)。
			//   实际上宽度变大了，中心点应该向左移动。

			// 中心点偏移量 (局部轴)
			let localCenterShiftX = 0;
			let localCenterShiftY = 0;

			if (activeHandle.includes('e')) localCenterShiftX = (currentW - primaryState.width) / 2;
			else if (activeHandle.includes('w')) localCenterShiftX = -(currentW - primaryState.width) / 2;

			if (activeHandle.includes('s')) localCenterShiftY = (currentH - primaryState.height) / 2;
			else if (activeHandle.includes('n'))
				localCenterShiftY = -(currentH - primaryState.height) / 2;

			// use original rotation
			const cosR = Math.cos(rad);
			const sinR = Math.sin(rad);
			const worldShiftX = localCenterShiftX * cosR - localCenterShiftY * sinR;
			const worldShiftY = localCenterShiftX * sinR + localCenterShiftY * cosR;

			editor.updateNode(dragTargetId, {
				width: currentW,
				height: currentH,
				x: primaryState.x + worldShiftX + (primaryState.width - currentW) / 2,
				y: primaryState.y + worldShiftY + (primaryState.height - currentH) / 2
			});
		} else if (dragMode === DragMode.Rotate) {
			// 旋转模式
			const primaryState = startNodeStates.get(dragTargetId!);
			if (!primaryState) return;

			const centerX = primaryState.x; // slideContainer 坐标
			const centerY = primaryState.y;

			// 计算鼠标当前角度
			const angle = Math.atan2(currentPos.y - centerY, currentPos.x - centerX);
			// 计算起始鼠标角度
			const startAngle = Math.atan2(dragStartPos.y - centerY, dragStartPos.x - centerX);

			const deltaAngle = angle - startAngle;

			// 新角度 (弧度 -> 角度)
			const newRotation = (primaryState.rotation + deltaAngle * (180 / Math.PI)) % 360;

			editor.updateNode(dragTargetId, {
				rotation: newRotation
			});
		}
	}

	function onWindowPointerUp(e: PointerEvent) {
		// 框选结束时，计算选中的物体
		if (dragMode === DragMode.Marquee && slideContainer) {
			const rect = container.getBoundingClientRect();
			const canvasX = e.clientX - rect.left;
			const canvasY = e.clientY - rect.top;
			const endPos = slideContainer.toLocal(new PIXI.Point(canvasX, canvasY));

			// 计算框选矩形
			const minX = Math.min(dragStartPos.x, endPos.x);
			const maxX = Math.max(dragStartPos.x, endPos.x);
			const minY = Math.min(dragStartPos.y, endPos.y);
			const maxY = Math.max(dragStartPos.y, endPos.y);

			// 检查哪些物体在框选矩形内
			const selectedIds: string[] = e.shiftKey || e.ctrlKey ? [...editor.selectedNodeIds] : [];

			editor.currentSlide.nodes.forEach((node) => {
				// 获取物体的边界框 (左上角 x,y + 宽高)
				const nodeLeft = node.x;
				const nodeTop = node.y;
				const nodeRight = node.x + (node.width ?? 0);
				const nodeBottom = node.y + (node.height ?? 0);

				// 检查矩形相交 (AABB intersection)
				const intersects =
					nodeLeft < maxX && nodeRight > minX && nodeTop < maxY && nodeBottom > minY;

				if (intersects && !selectedIds.includes(node.id)) {
					selectedIds.push(node.id);
				}
			});

			// 更新选中状态
			editor.selectedNodeIds = selectedIds;

			// 清除框选图形
			if (marqueeGraphic) marqueeGraphic.clear();
		} else if (dragMode !== DragMode.None) {
			// 拖拽结束，记录历史
			editor.snapshot();
		}

		dragMode = DragMode.None;
		dragTargetId = null;
		activeHandle = null;
		// Clear guides and candidates
		if (guidesGraphic) guidesGraphic.clear();
		snapManager.clear();
	}

	$effect(() => {
		if (!ready || !app || !slideContainer || !nodeLayer) return;

		updateLayout();

		// 每次数据变化，重绘 transformer
		updateTransformer();

		const nodes = editor.currentSlide.nodes;
		const currentIds = new Set(nodes.map((n) => n.id));

		// Cleanup
		for (const [id, view] of viewMap) {
			if (!currentIds.has(id)) {
				nodeLayer.removeChild(view);
				view.destroy();
				viewMap.delete(id);
			}
		}

		// Render & Update
		nodes.forEach((node) => {
			let view = viewMap.get(node.id);

			if (!view) {
				if (node.type === 'rect') view = new PIXI.Graphics();
				else if (node.type === 'circle') view = new PIXI.Graphics();
				else if (node.type === 'text')
					view = new PIXI.Text({ text: '', style: { fontFamily: 'Inter, sans-serif' } });
				else view = new PIXI.Container();

				view.eventMode = 'static';
				view.cursor = 'pointer';

				// 绑定物体上的事件 (主要是 Select 和 Move)
				view.on('pointerdown', (e) => {
					if (editor.activeTool === 'select') {
						e.stopPropagation(); // 阻止冒泡到 stage (防止取消选中)

						editor.selectNode(node.id, e.shiftKey || e.ctrlKey); // 选中自己 (Handle toggle)

						// 进入 Move 模式
						dragMode = DragMode.Move;
						dragTargetId = node.id;
						dragStartPos = slideContainer.toLocal(e.global); // 记录全局转局部

						startNodeStates.clear();
						// Only cache states for selected nodes
						editor.selectedNodeIds.forEach((id) => {
							const n = editor.currentSlide.nodes.find((x) => x.id === id);
							if (n) {
								startNodeStates.set(id, { ...n, width: n.width ?? 0, height: n.height ?? 0 });
							}
						});

						// **Cache Snap Candidates**
						// Exclude all selected nodes from candidates
						const selectedSet = new Set(editor.selectedNodeIds);
						const otherNodes = editor.currentSlide.nodes.filter((n) => !selectedSet.has(n.id));
						snapManager.startDrag(otherNodes, editor.project.width, editor.project.height);
					}
				});

				nodeLayer.addChild(view);
				viewMap.set(node.id, view);
			}

			// 更新视觉属性
			if (node.type === 'rect' && view instanceof PIXI.Graphics) {
				view.clear();
				view.roundRect(0, 0, node.width, node.height, node.cornerRadius);
				view.fill(node.fill);
				// 选中态由 Transformer 负责，这里不再画白边
				view.pivot.set(node.width / 2, node.height / 2);
			} else if (node.type === 'circle' && view instanceof PIXI.Graphics) {
				view.clear();
				view.ellipse(0, 0, node.width / 2, node.height / 2);
				view.fill(node.fill);
				// ellipse 0,0 即中心，无需 pivot
			} else if (node.type === 'text' && view instanceof PIXI.Text) {
				view.text = node.content;
				view.style.fontSize = node.fontSize;
				view.style.fill = node.fill;
				view.anchor.set(0.5, 0.5);
				if (editor.selectedNodeIds.includes(node.id)) {
					// 选中文本时可以加点效果? 还是统一交给 transformer?
					// 暂时不动
				}
			}

			const offsetX = node.type === 'text' ? view.width / 2 : node.width / 2;
			const offsetY = node.type === 'text' ? view.height / 2 : node.height / 2;
			// 修正：我们的数据结构里 x,y 是左上角？还是中心？
			// store.ts 里：x: 640-100, y: 360-100 (左上角).
			// 但 pivot 设置为 width/2, height/2，意味着 view.position 应该是中心点坐标。
			// 所以 view.position.set(node.x + node.width/2, node.y + node.height/2) 是对的。
			// Update: 之前的代码里：
			// view.position.set(node.x + offsetX, node.y + offsetY);
			// 这里的 node.x 是左上角。

			// 统一一下：view.position 设为几何中心。
			let centerX = node.x + (node.width ?? 0) / 2;
			let centerY = node.y + (node.height ?? 0) / 2;

			if (node.type === 'text' && view) {
				// 对于 Text，中心点基于其视觉尺寸
				// 注意：Text 的 anchor 是 0.5，所以 view.position 确实是中心
				// 但 node.x/y 是左上角
				// 所以 centerX = node.x + view.width / 2 / scaleX ?
				// view.width 是 scaled width.
				const w = view.width / Math.abs(view.scale.x || 1);
				const h = view.height / Math.abs(view.scale.y || 1);
				centerX = node.x + w / 2;
				centerY = node.y + h / 2;
			}

			// 特殊情况：Text 的 width/height 可能是 0 (初始)?
			// Text view.width 是自动计算的。node.width 暂时没用在 Text 上?
			// Schema 里 Text 没有 width/height (TransformSchema 只有 x,y,scale).
			// 等等，TextSchema extend TransformSchema?
			// Schema.ts: RectSchema extend TransformSchema (x,y..). Rect 有 width/height.
			// TextSchema extend TransformSchema. 也有 x,y. 但 width/height 没有显示定义在 TextSchema?
			// 但 TransformSchema 没有 width/height !
			// 查看 Schema.ts:
			// RectSchema = TransformSchema.extend({ width, height ... })
			// TextSchema = TransformSchema.extend({ content, fontSize ... }) -> 没有 width/height!

			// 这是一个潜在 bug。Text 怎么做 Transformer?
			// 我们需要获取 Text 的实际宽高。
			if (node.type === 'text' && view instanceof PIXI.Text) {
				// 这种情况下，我们不能依赖 node.width/height，而是 view.width/height
				// 但 updateTransformer 需要 node.width.
				// 临时方案：把 view.width 反写回 node (store)? 或者 transformer 读取 view.width?
				// 最好是 transformer 直接读 view.width / scaleX
				// 为了代码统一，我们暂时假设 updateTransformer 里会处理 text
				// 但 updateTransformer 用的是 node.width
				// 我们需要 hack 一下:
				// const w = node.type === 'text' ? view.width / node.scaleX : node.width;
				// 上面 updateTransformer 逻辑里改一下
			}

			view.position.set(centerX, centerY);
			view.rotation = (node.rotation * Math.PI) / 180;
			view.scale.set(node.scaleX, node.scaleY);
			view.alpha = node.opacity;
			view.visible = node.visible;
			view.zIndex = node.zIndex;
		});

		// 再次调用 transformer update 以确保 Text 宽高正确 (如果依赖 view 的话)
		// updateTransformer();
	});
</script>

<svelte:window onpointermove={onWindowPointerMove} onpointerup={onWindowPointerUp} />

<div bind:this={container} class="h-full w-full touch-none overflow-hidden bg-[#1a1b1e]"></div>
