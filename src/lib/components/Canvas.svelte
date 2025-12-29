<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import * as PIXI from 'pixi.js';
  import { editor } from '$lib/store.svelte';

  let container: HTMLDivElement;
  let app: PIXI.Application;
  
  // 视图账本
  const viewMap = new Map<string, PIXI.Container>(); 

  // --- 拖拽状态管理 (本地临时状态) ---
  let isDragging = false;
  let dragTargetId: string | null = null;
  let dragOffset = { x: 0, y: 0 };

  onMount(async () => {
    app = new PIXI.Application();
    await app.init({ 
      background: '#1a1b1e',
      resizeTo: container,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
    });
    container.appendChild(app.canvas);
    app.stage.sortableChildren = true;

    // [NEW] 点击空白处取消选中
    app.stage.eventMode = 'static';
    app.stage.hitArea = app.screen;
    app.stage.on('pointerdown', (e) => {
        // 如果点击的是 Stage 本身（不是物体），则取消选中
        if (e.target === app.stage) {
            editor.selectNode(null);
        }
    });
  });

  // --- 全局鼠标移动监听 (放在 window 上更丝滑，防止鼠标甩出屏幕) ---
  function onWindowPointerMove(e: PointerEvent) {
    if (!isDragging || !dragTargetId || !app) return;

    // 1. 将屏幕坐标转换为 Canvas 内部坐标
    // canvas.getBoundingClientRect() 必须实时获取，因为窗口可能缩放
    const rect = app.canvas.getBoundingClientRect();
    const scaleX = app.canvas.width / rect.width; 
    const scaleY = app.canvas.height / rect.height;

    // 2. 计算鼠标在 Canvas 里的位置
    const mouseX = (e.clientX - rect.left) * (app.canvas.width / rect.width / window.devicePixelRatio); 
    const mouseY = (e.clientY - rect.top) * (app.canvas.height / rect.height / window.devicePixelRatio);

    // 3. 计算物体新位置 (鼠标位置 - 偏移量)
    const newX = mouseX - dragOffset.x;
    const newY = mouseY - dragOffset.y;

    // 4. 更新 Store (数据驱动视图！)
    editor.updateNode(dragTargetId, { x: newX, y: newY });
  }

  function onWindowPointerUp() {
    isDragging = false;
    dragTargetId = null;
  }

  // --- 核心同步循环 ---
  $effect(() => {
    if (!app) return;

    const nodes = editor.currentSlide.nodes;
    const currentIds = new Set(nodes.map(n => n.id));

    // Cleanup
    for (const [id, view] of viewMap) {
      if (!currentIds.has(id)) {
        app.stage.removeChild(view);
        view.destroy();
        viewMap.delete(id);
      }
    }

    // Render & Update
    nodes.forEach(node => {
      let view = viewMap.get(node.id);

      // [NEW] 选中状态的高亮颜色
      const isSelected = editor.selectedNodeId === node.id;

      // --- [创建逻辑] ---
      if (!view) {
        if (node.type === 'rect') {
          view = new PIXI.Graphics();
        } else {
          view = new PIXI.Container();
        }
        
        // [NEW] 开启交互能力
        view.eventMode = 'static'; // 允许接收事件
        view.cursor = 'pointer';   // 鼠标变小手

        // [NEW] 绑定拖拽事件
        view.on('pointerdown', (e) => {
            // 1. 选中它
            editor.selectNode(node.id);
            
            // 2. 开始拖拽
            isDragging = true;
            dragTargetId = node.id;

            // 3. 计算偏移量 (鼠标点击位置 - 物体当前位置)
            // 这样拖拽时物体不会瞬间“跳”到鼠标中心
            const localPos = e.getLocalPosition(view!.parent!); // 获取父容器坐标系下的鼠标
            dragOffset.x = localPos.x - node.x;
            dragOffset.y = localPos.y - node.y;
            
            e.stopPropagation(); // 防止冒泡到 Stage (导致取消选中)
        });

        app.stage.addChild(view);
        viewMap.set(node.id, view);
      }

      // --- [更新逻辑] ---
      
      if (node.type === 'rect' && view instanceof PIXI.Graphics) {
         view.clear();
         view.roundRect(0, 0, node.width, node.height, node.cornerRadius);
         view.fill(node.fill);
         
         // [NEW] 如果被选中，画一个边框
         if (isSelected) {
             view.stroke({ width: 2, color: '#ffffff' }); // 白色选中框
         }
         
         view.pivot.set(node.width / 2, node.height / 2);
      }

      const offsetX = node.type === 'rect' ? node.width / 2 : 0;
      const offsetY = node.type === 'rect' ? node.height / 2 : 0;

      view.position.set(node.x + offsetX, node.y + offsetY);
      view.rotation = (node.rotation * Math.PI) / 180;
      view.scale.set(node.scaleX, node.scaleY);
      view.alpha = node.opacity;
      view.visible = node.visible;
      view.zIndex = node.zIndex;
    });
  });

  onDestroy(() => {
    app?.destroy(true, { children: true });
  });
</script>

<svelte:window onpointermove={onWindowPointerMove} onpointerup={onWindowPointerUp} />

<div bind:this={container} class="w-full h-full overflow-hidden touch-none"></div>