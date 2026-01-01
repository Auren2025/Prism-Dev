<script lang="ts">
	import { onMount } from 'svelte';
	import * as PIXI from 'pixi.js';
	import { editor } from '$lib/store.svelte';
	import type { PrismNode } from '$lib/schema';
	import { InteractionManager, DragMode } from '$lib/canvas/InteractionManager';
	import { SnapManager } from '$lib/canvas/SnapManager';

	let container: HTMLDivElement;
	let app: PIXI.Application;

	// View map: Map<NodeId, DisplayObject>
	const viewMap = new Map<string, any>();

	// --- Stage Structure ---
	let slideContainer: PIXI.Container;
	let bgLayer: PIXI.Container;
	let nodeLayer: PIXI.Container;
	let transformerLayer: PIXI.Container;

	let bgGraphic: PIXI.Graphics;
	let transformerGraphic: PIXI.Graphics;
	let marqueeGraphic: PIXI.Graphics;
	let guidesGraphic: PIXI.Graphics;

	// --- Managers ---
	const snapManager = new SnapManager(5);
	let iManager: InteractionManager;

	// Cursor Map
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
			"url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' class='lucide lucide-rotate-cw'><path d='M21 12a9 9 0 1 1-9-9c-2.52 0-4.93 1-6.74 2.74L2.1 8'/><path d='M2.1 8h6V2'/></svg>\") 12 12, auto"
	};

	let ready = $state(false);

	function updateLayout() {
		if (!app || !slideContainer || !bgGraphic) return;

		const screenW = container.clientWidth;
		const screenH = container.clientHeight;
		if (screenW === 0 || screenH === 0) return;

		const projectW = editor.project.width;
		const projectH = editor.project.height;
		const padding = 100;

		const scale = Math.min((screenW - padding * 2) / projectW, (screenH - padding * 2) / projectH);
		slideContainer.scale.set(scale);
		slideContainer.x = (screenW - projectW * scale) / 2;
		slideContainer.y = (screenH - projectH * scale) / 2;

		bgGraphic.clear();
		bgGraphic.rect(-4, -4, projectW + 8, projectH + 8);
		bgGraphic.fill({ color: 0x000000, alpha: 0.3 });
		bgGraphic.rect(0, 0, projectW, projectH);
		bgGraphic.fill(editor.currentSlide.background);
	}

	function updateTransformer() {
		if (!transformerGraphic) return;
		transformerGraphic.clear();

		const selectedIds = editor.selectedNodeIds;
		if (selectedIds.length === 0) return;

		const colors = { border: 0x3b82f6, handleFill: 0xffffff, handleStroke: 0x3b82f6 };
		const handleSize = 8 / slideContainer.scale.x;
		const borderSize = 2 / slideContainer.scale.x;

		if (selectedIds.length === 1) {
			const nodeId = selectedIds[0];
			const node = editor.currentSlide.nodes.find((n) => n.id === nodeId);
			if (!node) return;
			const view = viewMap.get(node.id);
			if (!view) return;

			const w = node.type === 'text' ? view.width : (node.width ?? 0) * node.scaleX;
			const h = node.type === 'text' ? view.height : (node.height ?? 0) * node.scaleY;

			transformerGraphic.position.set(node.x + w / 2, node.y + h / 2);
			transformerGraphic.rotation = (node.rotation * Math.PI) / 180;
			transformerGraphic.scale.set(1, 1);

			const localLeft = -w / 2,
				localTop = -h / 2;
			transformerGraphic.rect(localLeft, localTop, w, h);
			transformerGraphic.stroke({ width: borderSize, color: colors.border });

			const handles = [
				{ x: localLeft, y: localTop, id: 'nw' },
				{ x: 0, y: localTop, id: 'n' },
				{ x: -localLeft, y: localTop, id: 'ne' },
				{ x: -localLeft, y: 0, id: 'e' },
				{ x: -localLeft, y: -localTop, id: 'se' },
				{ x: 0, y: -localTop, id: 's' },
				{ x: localLeft, y: -localTop, id: 'sw' },
				{ x: localLeft, y: 0, id: 'w' },
				{ x: 0, y: localTop - 20 / slideContainer.scale.x, id: 'rotate' }
			];

			handles.forEach((sh) => {
				if (sh.id === 'rotate') {
					transformerGraphic.circle(sh.x, sh.y, handleSize / 1.5);
				} else {
					transformerGraphic.rect(
						sh.x - handleSize / 2,
						sh.y - handleSize / 2,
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
		} else {
			// Multi-selection bounding box
			transformerGraphic.position.set(0, 0);
			transformerGraphic.rotation = 0;
			let minX = Infinity,
				minY = Infinity,
				maxX = -Infinity,
				maxY = -Infinity;

			selectedIds.forEach((id) => {
				const node = editor.currentSlide.nodes.find((n) => n.id === id);
				const view = viewMap.get(id);
				if (!node || !view) return;
				const localBounds = view.getLocalBounds();
				const tl = slideContainer.toLocal(
					view.toGlobal(new PIXI.Point(localBounds.minX, localBounds.minY))
				);
				const tr = slideContainer.toLocal(
					view.toGlobal(new PIXI.Point(localBounds.maxX, localBounds.minY))
				);
				const br = slideContainer.toLocal(
					view.toGlobal(new PIXI.Point(localBounds.maxX, localBounds.maxY))
				);
				const bl = slideContainer.toLocal(
					view.toGlobal(new PIXI.Point(localBounds.minX, localBounds.maxY))
				);
				minX = Math.min(minX, tl.x, tr.x, br.x, bl.x);
				maxX = Math.max(maxX, tl.x, tr.x, br.x, bl.x);
				minY = Math.min(minY, tl.y, tr.y, br.y, bl.y);
				maxY = Math.max(maxY, tl.y, tr.y, br.y, bl.y);
			});

			if (minX !== Infinity) {
				transformerGraphic.rect(minX, minY, maxX - minX, maxY - minY);
				transformerGraphic.stroke({ width: borderSize, color: colors.border });
			}
		}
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

		slideContainer = new PIXI.Container();
		app.stage.addChild(slideContainer);

		bgLayer = new PIXI.Container();
		nodeLayer = new PIXI.Container();
		transformerLayer = new PIXI.Container();
		slideContainer.addChild(bgLayer, nodeLayer, transformerLayer);

		bgGraphic = new PIXI.Graphics();
		bgLayer.addChild(bgGraphic);

		transformerGraphic = new PIXI.Graphics();
		transformerLayer.addChild(transformerGraphic);

		marqueeGraphic = new PIXI.Graphics();
		slideContainer.addChild(marqueeGraphic);

		guidesGraphic = new PIXI.Graphics();
		slideContainer.addChild(guidesGraphic);

		iManager = new InteractionManager(
			editor,
			snapManager,
			app,
			slideContainer,
			transformerGraphic,
			marqueeGraphic,
			guidesGraphic,
			viewMap
		);

		app.canvas.addEventListener('contextmenu', (e) => {
			handleContextMenu(e);
		});

		app.stage.eventMode = 'static';
		app.stage.hitArea = app.screen;

		app.stage.on('pointerdown', (e: PIXI.FederatedPointerEvent) => {
			iManager.handlePointerDown(
				e,
				nodeLayer,
				new Set([app.stage, slideContainer, bgLayer, bgGraphic])
			);
		});

		app.stage.on('pointermove', (e: PIXI.FederatedPointerEvent) => {
			if (iManager.dragMode !== DragMode.None) return;
			// Update cursor when not dragging
			if (editor.selectedNodeIds.length === 1) {
				const nodeId = editor.selectedNodeIds[0];
				const node = editor.currentSlide.nodes.find((n) => n.id === nodeId);
				const view = viewMap.get(nodeId);
				if (node && view) {
					const localPos = transformerGraphic.toLocal(e.global);
					const w = node.type === 'text' ? view.width : (node.width ?? 0) * node.scaleX;
					const h = node.type === 'text' ? view.height : (node.height ?? 0) * node.scaleY;
					const handle = iManager.getHandleAtLocalPoint(localPos, w, h);
					app.canvas.style.cursor = handle ? cursorMap[handle] : 'default';
					return;
				}
			}
			app.canvas.style.cursor = 'default';
		});

		const resizeObserver = new ResizeObserver(() => {
			app.resize();
			updateLayout();
		});
		resizeObserver.observe(container);

		updateLayout();
		ready = true;
	});

	function onWindowPointerMove(e: PointerEvent) {
		if (!iManager || iManager.dragMode === DragMode.None || !slideContainer) return;

		const rect = container.getBoundingClientRect();
		const currentPos = slideContainer.toLocal(
			new PIXI.Point(e.clientX - rect.left, e.clientY - rect.top)
		);
		iManager.handleMove(currentPos);
	}

	function onWindowPointerUp(e: PointerEvent) {
		if (!iManager) return;
		const rect = container.getBoundingClientRect();
		const currentPos = slideContainer.toLocal(
			new PIXI.Point(e.clientX - rect.left, e.clientY - rect.top)
		);
		iManager.handlePointerUp(currentPos, e.shiftKey, e.ctrlKey);
	}

	// --- Context Menu ---
	let menuVisible = $state(false);
	let menuPos = $state({ x: 0, y: 0 });

	function handleContextMenu(e: MouseEvent) {
		e.preventDefault();
		e.stopPropagation();
		menuVisible = true;
		menuPos = { x: e.clientX, y: e.clientY };
	}

	function closeMenu(e?: MouseEvent) {
		if (e && e.button === 2) return; // Ignore right click for closing
		menuVisible = false;
	}

	$effect(() => {
		if (!ready || !app || !slideContainer || !nodeLayer) return;

		updateLayout();
		updateTransformer();

		const usedIds = new Set<string>();

		function renderNodes(nodes: PrismNode[], container: PIXI.Container) {
			nodes.forEach((node) => {
				usedIds.add(node.id);
				let view = viewMap.get(node.id);

				if (!view) {
					if (node.type === 'rect' || node.type === 'circle') view = new PIXI.Graphics();
					else if (node.type === 'text')
						view = new PIXI.Text({ text: '', style: { fontFamily: 'Inter, sans-serif' } });
					else if (node.type === 'group') view = new PIXI.Container();

					if (view) {
						view.eventMode = 'static';
						view.cursor = 'pointer';
						view.on('pointerdown', (e: PIXI.FederatedPointerEvent) =>
							iManager.handleNodePointerDown(node, e)
						);
						container.addChild(view);
						viewMap.set(node.id, view);
					}
				}

				if (!view) return;

				// Make sure view is in the correct parent container
				if (view.parent !== container) {
					view.parent?.removeChild(view);
					container.addChild(view);
				}

				if (node.type === 'rect' && view instanceof PIXI.Graphics) {
					view.clear().roundRect(0, 0, node.width, node.height, node.cornerRadius).fill(node.fill);
					view.pivot.set(node.width / 2, node.height / 2);
				} else if (node.type === 'circle' && view instanceof PIXI.Graphics) {
					view
						.clear()
						.ellipse(0, 0, node.width / 2, node.height / 2)
						.fill(node.fill);
				} else if (node.type === 'text' && view instanceof PIXI.Text) {
					view.text = node.content;
					view.style.fontSize = node.fontSize;
					view.style.fill = node.fill;
					view.anchor.set(0.5, 0.5);
				} else if (node.type === 'group' && view instanceof PIXI.Container) {
					renderNodes(node.children, view);
					view.pivot.set(node.width / 2, node.height / 2);
				}

				const w = node.type === 'text' ? view.width / Math.abs(view.scale.x || 1) : node.width;
				const h = node.type === 'text' ? view.height / Math.abs(view.scale.y || 1) : node.height;

				view.position.set(node.x + w / 2, node.y + h / 2);
				view.rotation = (node.rotation * Math.PI) / 180;
				view.scale.set(node.scaleX, node.scaleY);
				view.alpha = node.opacity;
				view.visible = node.visible;
				view.zIndex = node.zIndex;
			});
		}

		renderNodes(editor.currentSlide.nodes, nodeLayer);

		// Cleanup views
		for (const [id, view] of viewMap) {
			if (!usedIds.has(id)) {
				view.parent?.removeChild(view);
				view.destroy({ children: true });
				viewMap.delete(id);
			}
		}
	});
</script>

<svelte:window
	onpointermove={onWindowPointerMove}
	onpointerup={onWindowPointerUp}
	onclick={closeMenu}
	oncontextmenu={closeMenu}
	onkeydown={(e) => {
		if (e.ctrlKey && e.key === 'g') {
			e.preventDefault();
			if (e.shiftKey) editor.ungroupSelectedNodes();
			else editor.groupSelectedNodes();
		}
		if (e.key === 'Delete' || e.key === 'Backspace') {
			// Don't delete if user is typing in an input
			if (
				document.activeElement?.tagName === 'INPUT' ||
				document.activeElement?.tagName === 'TEXTAREA'
			)
				return;
			editor.deleteSelectedNodes();
		}
	}}
/>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={container}
	class="h-full w-full touch-none overflow-hidden bg-[#1a1b1e]"
	oncontextmenu={handleContextMenu}
></div>

{#if menuVisible}
	<div
		class="context-menu fixed min-w-40 overflow-hidden rounded-lg border border-white/10 bg-[#2a2b2e]/95 p-1 shadow-2xl backdrop-blur-md"
		style="left: {menuPos.x}px; top: {menuPos.y}px; z-index: 999999;"
	>
		<button
			class="flex w-full items-center px-3 py-2 text-left text-sm text-white hover:bg-white/10 disabled:opacity-30"
			disabled={editor.selectedNodeIds.length < 2}
			onclick={() => {
				editor.groupSelectedNodes();
				closeMenu();
			}}
		>
			组合 (Group)
			<span class="ml-auto text-xs opacity-50">Ctrl+G</span>
		</button>
		<button
			class="flex w-full items-center px-3 py-2 text-left text-sm text-white hover:bg-white/10 disabled:opacity-30"
			disabled={!editor.selectedNodeIds.some((id) =>
				editor.currentSlide.nodes.find((n) => n.id === id && n.type === 'group')
			)}
			onclick={() => {
				editor.ungroupSelectedNodes();
				closeMenu();
			}}
		>
			解组 (Ungroup)
			<span class="ml-auto text-xs opacity-50">Ctrl+Shift+G</span>
		</button>

		<div class="my-1 border-t border-white/10"></div>

		<button
			class="flex w-full items-center px-3 py-2 text-left text-sm text-white hover:bg-white/10"
			onclick={() => {
				editor.undo();
				closeMenu();
			}}
			disabled={!editor.canUndo}
		>
			撤销 (Undo)
		</button>
		<button
			class="flex w-full items-center px-3 py-2 text-left text-sm text-white hover:bg-white/10"
			onclick={() => {
				editor.redo();
				closeMenu();
			}}
			disabled={!editor.canRedo}
		>
			重作 (Redo)
		</button>

		<div class="my-1 border-t border-white/10"></div>

		<button
			class="flex w-full items-center px-3 py-2 text-left text-sm text-red-400 hover:bg-red-500/10"
			onclick={() => {
				editor.deleteSelectedNodes();
				closeMenu();
			}}
		>
			删除 (Delete)
			<span class="ml-auto text-xs opacity-50">Backspace</span>
		</button>
	</div>
{/if}
