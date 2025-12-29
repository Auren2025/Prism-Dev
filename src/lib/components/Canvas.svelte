<!-- src/lib/components/Canvas.svelte -->

<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import * as PIXI from 'pixi.js';
  import { editor } from '$lib/store.svelte';

  let container: HTMLDivElement;
  let app: PIXI.Application;
  
  // 账本：记录 [ID -> Pixi对象] 的映射关系
  // 这样我们更新时，能直接找到对应的图形，而不用全部删了重画
  const viewMap = new Map<string, PIXI.Container>(); 

  onMount(async () => {
    // 1. 初始化 Pixi
    app = new PIXI.Application();
    await app.init({ 
      background: '#1a1b1e', // 跟背景色一致
      resizeTo: container,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
    });
    container.appendChild(app.canvas);
    
    // 开启自动排序，这样 zIndex 才会生效
    app.stage.sortableChildren = true;
  });

  // 2. 响应式同步 (The Sync Loop)
  // Svelte 5 的 $effect 会自动监听 editor.currentSlide.nodes 的变化
  $effect(() => {
    if (!app) return;

    const nodes = editor.currentSlide.nodes;
    const currentIds = new Set(nodes.map(n => n.id));

    // A. 清理阶段：数据里没了，画布上也要删掉
    for (const [id, view] of viewMap) {
      if (!currentIds.has(id)) {
        app.stage.removeChild(view);
        view.destroy();
        viewMap.delete(id);
      }
    }

    // B. 渲染阶段：遍历数据，新建或更新
    nodes.forEach(node => {
      let view = viewMap.get(node.id);

      // --- [创建逻辑] ---
      if (!view) {
        if (node.type === 'rect') {
          view = new PIXI.Graphics();
        } else {
          // 以后处理 Text
          view = new PIXI.Container();
        }
        
        // 初始设置
        view.label = node.id; // 方便调试
        app.stage.addChild(view);
        viewMap.set(node.id, view);
      }

      // --- [更新逻辑] (这一步每帧都会运行，保持高性能) ---
      
      // 1. 更新几何形状 (只有矩形需要重画)
      if (node.type === 'rect' && view instanceof PIXI.Graphics) {
         view.clear();
         // 注意：Pixi 的颜色需要是 hex 字符串或数字
         view.roundRect(0, 0, node.width, node.height, node.cornerRadius);
         view.fill(node.fill);
         // 设置中心点为几何中心，方便旋转
         view.pivot.set(node.width / 2, node.height / 2);
      }

      // 2. 更新通用变换 (位置、旋转、缩放)
      // 注意：我们在数据里存的是左上角坐标，但 Pixi 设置了 pivot 居中
      // 所以位置需要补偿 + width/2
      const offsetX = node.type === 'rect' ? node.width / 2 : 0;
      const offsetY = node.type === 'rect' ? node.height / 2 : 0;

      view.position.set(node.x + offsetX, node.y + offsetY);
      view.rotation = (node.rotation * Math.PI) / 180; // 角度转弧度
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

<div bind:this={container} class="w-full h-full overflow-hidden"></div>