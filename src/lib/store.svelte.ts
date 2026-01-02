import { v4 as uuidv4 } from 'uuid';
import type { PrismProject, PrismNode, PrismSlide, PrismAnimation } from './schema';
import { getNodeBounds, getGroupBounds } from './utils/geometry';
import { ease } from './utils/easing';

// ---------------------------------------------------------
// 工厂函数：创建一个初始的空项目
// ---------------------------------------------------------
function createDefaultProject(): PrismProject {
    const slideId = uuidv4();
    const rectId = uuidv4();

    return {
        version: '1.0',
        name: '未命名项目',
        width: 1280,
        height: 720,
        slides: [
            {
                id: slideId,
                index: 0,
                background: '#1a1b1e', // 深灰背景
                nodes: [
                    {
                        id: rectId,
                        type: 'rect',
                        x: 640 - 100, // 默认居中
                        y: 360 - 100,
                        width: 200,
                        height: 200,
                        fill: '#3b82f6', // 经典的 Pixi 蓝
                        cornerRadius: 20,
                        rotation: 0,
                        scaleX: 1,
                        scaleY: 1,
                        opacity: 1,
                        visible: true,
                        zIndex: 1 // [保险] 默认层级比 0 高一点
                    }
                ]
            }
        ]
    };
}

// ---------------------------------------------------------
// Store 类：管理整个编辑器的状态
// ---------------------------------------------------------
class EditorStore {
    // 1. 全局状态 (使用 $state 标记为响应式)
    project = $state<PrismProject>(createDefaultProject());

    // 历史记录栈 (用于 Undo/Redo)
    history: { project: PrismProject; currentSlideIndex: number; selectedNodeIds: string[] }[] = [];
    historyIndex = -1; // -1 表示没有历史，或者当前是最新的

    // 当前选中的是第几页 PPT
    currentSlideIndex = $state(0);

    // 当前选中的物体 IDs (支持多选)
    selectedNodeIds = $state<string[]>([]);

    // 3. 工具栏状态
    activeTool = $state<'select' | 'rect' | 'circle' | 'text'>('select');
    viewMode = $state<'design' | 'animate'>('design');

    // 4. 时间轴状态
    isPlaying = $state(false);
    currentTime = $state(0); // 当前播放时间（秒）
    duration = $state(4); // 总时长（秒），默认 4 秒
    isLooping = $state(false);
    playheadPosition = $state(0); // 播放头位置（秒）
    selectedAnimationId = $state<string | null>(null); // 当前正在编辑的动画 ID

    constructor() {
        // 初始化时保存一次状态，作为起点
        this.snapshot();
    }

    // =========================================================
    // 历史记录管理 (Undo/Redo)
    // =========================================================

    /**
     * 保存快照
     * 在执行任何修改 project 的操作之前或之后调用
     */
    snapshot() {
        // 如果当前处于历史中间（做过 undo），则丢弃后面的记录
        if (this.historyIndex < this.history.length - 1) {
            this.history = this.history.slice(0, this.historyIndex + 1);
        }

        // 深拷贝当前状态
        const stateClone = {
            project: structuredClone($state.snapshot(this.project)),
            currentSlideIndex: this.currentSlideIndex,
            selectedNodeIds: [...this.selectedNodeIds] // Shallow copy array is enough since strings are immutable
        };

        this.history.push(stateClone);
        this.historyIndex++;

        // 限制历史长度（例如 50 步）
        if (this.history.length > 50) {
            this.history.shift();
            this.historyIndex--;
        }
    }

    // Computed properties for UI state
    get canUndo(): boolean {
        return this.historyIndex > 0;
    }

    get canRedo(): boolean {
        return this.historyIndex < this.history.length - 1;
    }

    undo() {
        if (!this.canUndo) return;
        this.historyIndex--;
        const previousState = this.history[this.historyIndex];

        this.project = structuredClone(previousState.project);
        this.currentSlideIndex = previousState.currentSlideIndex;
        this.selectedNodeIds = [...previousState.selectedNodeIds];
    }

    redo() {
        if (!this.canRedo) return;
        this.historyIndex++;
        const nextState = this.history[this.historyIndex];

        this.project = structuredClone(nextState.project);
        this.currentSlideIndex = nextState.currentSlideIndex;
        this.selectedNodeIds = [...nextState.selectedNodeIds];
    }

    setActiveTool(tool: 'select' | 'rect' | 'circle' | 'text') {
        this.activeTool = tool;
        // 切换工具时取消选中，以免误操作
        if (tool !== 'select') {
            this.selectedNodeIds = [];
        }
    }

    // 2. 衍生状态 (Getters)
    get currentSlide(): PrismSlide {
        return this.project.slides[this.currentSlideIndex];
    }

    // Helper to get single selected ID if only one is selected (compatibility)
    get selectedNodeId(): string | null {
        return this.selectedNodeIds.length === 1 ? this.selectedNodeIds[0] : null;
    }

    // =========================================================
    // 幻灯片管理 (Slide Actions)
    // =========================================================

    // 切换当前页
    selectSlide(index: number) {
        if (index >= 0 && index < this.project.slides.length) {
            this.currentSlideIndex = index;
            this.selectedNodeIds = []; // 切页时取消选中物体
        }
    }

    // 新增一页
    addSlide() {
        const newSlide: PrismSlide = {
            id: uuidv4(),
            index: this.project.slides.length,
            background: '#1a1b1e',
            nodes: [], // 新页默认是空的
            note: ''
        };
        this.project.slides.push(newSlide);
        // 自动切换到新的一页
        this.currentSlideIndex = this.project.slides.length - 1;
        this.selectedNodeIds = [];

        this.snapshot(); // Record state after change
    }

    // 删除一页
    deleteSlide(index: number) {
        // 保护机制：至少保留一页
        if (this.project.slides.length <= 1) return;

        // 核心删除逻辑
        this.project.slides.splice(index, 1);

        // 修正当前页码
        if (this.currentSlideIndex >= index) {
            this.currentSlideIndex = Math.max(0, this.currentSlideIndex - 1);
        }
        this.selectedNodeIds = [];

        this.snapshot();
    }

    // =========================================================
    // 物体管理 (Node Actions)
    // =========================================================

    // 选中物体
    // id: null to deselect all (or empty string/undefined?)
    // toggle: if true, adds/removes from selection. if false, replaces selection.
    selectNode(id: string | null, toggle = false) {
        if (id === null) {
            this.selectedNodeIds = [];
            return;
        }

        if (toggle) {
            if (this.selectedNodeIds.includes(id)) {
                this.selectedNodeIds = this.selectedNodeIds.filter(idx => idx !== id);
            } else {
                this.selectedNodeIds = [...this.selectedNodeIds, id];
            }
        } else {
            // 非 toggle 模式 (没有按 Shift/Ctrl)
            // 关键改动：如果点击的对象已经在选择中，保持多选状态！
            // 这样用户可以点击多选组中的任意一个来开始拖拽
            if (this.selectedNodeIds.includes(id)) {
                // 对象已经选中，不做任何改动 (保持多选)
                return;
            }
            // 对象不在选择中，替换为单选
            this.selectedNodeIds = [id];
        }
    }

    // 删除指定 ID 的物体
    deleteNode(id: string) {
        this.currentSlide.nodes = this.currentSlide.nodes.filter(n => n.id !== id);
        if (this.selectedNodeIds.includes(id)) {
            this.selectedNodeIds = this.selectedNodeIds.filter(idx => idx !== id);
        }

        this.snapshot();
    }

    // 删除所有选中的物体
    deleteSelectedNodes() {
        if (this.selectedNodeIds.length === 0) return;

        const idsToRemove = new Set(this.selectedNodeIds);
        this.currentSlide.nodes = this.currentSlide.nodes.filter(n => !idsToRemove.has(n.id));
        this.selectedNodeIds = [];

        this.snapshot();
    }

    // 修改任意物体的属性
    updateNode(nodeId: string, props: Partial<PrismNode>, recordHistory = false) {
        const node = this.findNodeById(nodeId);
        if (node) {
            // 如果需要记录历史（比如拖拽结束时），则先快照
            Object.assign(node, props);

            if (recordHistory) this.snapshot();
        }
    }

    findNodeById(id: string, nodes: PrismNode[] = this.currentSlide.nodes): PrismNode | null {
        for (const node of nodes) {
            if (node.id === id) return node;
            if (node.type === 'group') {
                const found = this.findNodeById(id, node.children);
                if (found) return found;
            }
        }
        return null;
    }

    getTopLevelNode(id: string): PrismNode | null {
        for (const node of this.currentSlide.nodes) {
            if (node.id === id) return node;
            if (node.type === 'group' && this.findNodeById(id, node.children)) {
                return node;
            }
        }
        return null;
    }

    // 修改项目尺寸
    updateProjectDimensions(width: number, height: number, recordHistory = false) {
        this.project.width = width;
        this.project.height = height;
        if (recordHistory) this.snapshot();
    }

    // =========================================================
    // 层级管理 (Layer Management) - 基于数组顺序
    // =========================================================

    // 数组末尾 = 最上层 (Front)
    // 数组开头 = 最下层 (Back)

    bringToFront(id: string) {
        const nodes = this.currentSlide.nodes;
        const index = nodes.findIndex(n => n.id === id);
        if (index === -1 || index === nodes.length - 1) return;

        // 移到末尾
        const [node] = nodes.splice(index, 1);
        nodes.push(node);

        // 重新分配 zIndex (虽然现在逻辑以数组顺序为准，但保持属性一致是个好习惯)
        this.reorderZIndices();

        this.snapshot();
    }

    sendToBack(id: string) {
        const nodes = this.currentSlide.nodes;
        const index = nodes.findIndex(n => n.id === id);
        if (index === -1 || index === 0) return;

        // 移到开头
        const [node] = nodes.splice(index, 1);
        nodes.unshift(node);

        this.reorderZIndices();

        this.snapshot();
    }

    // 拖拽排序专用：将物体从 fromIndex 移动到 toIndex
    reorderNode(fromIndex: number, toIndex: number) {
        const nodes = this.currentSlide.nodes;
        if (fromIndex < 0 || fromIndex >= nodes.length || toIndex < 0 || toIndex >= nodes.length) return;
        if (fromIndex === toIndex) return;

        const [item] = nodes.splice(fromIndex, 1);
        nodes.splice(toIndex, 0, item);

        this.reorderZIndices();

        this.snapshot();
    }

    private reorderZIndices() {
        this.currentSlide.nodes.forEach((node, i) => {
            node.zIndex = i;
        });
    }

    // =========================================================
    // 对齐工具 (Alignment Tools) - 类似 Keynote/Figma
    // =========================================================

    private getSelectedNodes() {
        return this.currentSlide.nodes.filter(n => this.selectedNodeIds.includes(n.id));
    }

    // 左对齐 (所有对象对齐到最左边的边缘)
    alignLeft() {
        const nodes = this.getSelectedNodes();
        if (nodes.length < 2) return;

        const minLeft = Math.min(...nodes.map(n => getNodeBounds(n).left));
        nodes.forEach(n => {
            n.x = minLeft;
        });
        this.snapshot();
    }

    // 右对齐
    alignRight() {
        const nodes = this.getSelectedNodes();
        if (nodes.length < 2) return;

        const maxRight = Math.max(...nodes.map(n => getNodeBounds(n).right));
        nodes.forEach(n => {
            n.x = maxRight - (n.width ?? 0);
        });
        this.snapshot();
    }

    // 顶对齐
    alignTop() {
        const nodes = this.getSelectedNodes();
        if (nodes.length < 2) return;

        const minTop = Math.min(...nodes.map(n => getNodeBounds(n).top));
        nodes.forEach(n => {
            n.y = minTop;
        });
        this.snapshot();
    }

    // 底对齐
    alignBottom() {
        const nodes = this.getSelectedNodes();
        if (nodes.length < 2) return;

        const maxBottom = Math.max(...nodes.map(n => getNodeBounds(n).bottom));
        nodes.forEach(n => {
            n.y = maxBottom - (n.height ?? 0);
        });
        this.snapshot();
    }

    // 水平居中对齐 (所有对象的中心水平对齐)
    alignCenterHorizontal() {
        const nodes = this.getSelectedNodes();
        if (nodes.length < 2) return;

        // 使用工具函数计算整体边界
        const groupBounds = getGroupBounds(nodes);
        if (!groupBounds) return;

        nodes.forEach(n => {
            const b = getNodeBounds(n);
            n.x = groupBounds.centerX - b.width / 2;
        });
        this.snapshot();
    }

    // 垂直居中对齐
    alignCenterVertical() {
        const nodes = this.getSelectedNodes();
        if (nodes.length < 2) return;

        const groupBounds = getGroupBounds(nodes);
        if (!groupBounds) return;

        nodes.forEach(n => {
            const b = getNodeBounds(n);
            n.y = groupBounds.centerY - b.height / 2;
        });
        this.snapshot();
    }

    // 居中到画布 (组的中心移动到画布中心)
    alignToCanvasCenter() {
        const nodes = this.getSelectedNodes();
        if (nodes.length === 0) return;

        const groupBounds = getGroupBounds(nodes);
        if (!groupBounds) return;

        const canvasCenterX = this.project.width / 2;
        const canvasCenterY = this.project.height / 2;

        const deltaX = canvasCenterX - groupBounds.centerX;
        const deltaY = canvasCenterY - groupBounds.centerY;

        nodes.forEach(n => {
            n.x += deltaX;
            n.y += deltaY;
        });
        this.snapshot();
    }

    // 水平均匀分布
    distributeHorizontal() {
        const nodes = this.getSelectedNodes();
        if (nodes.length < 3) return;

        // 按 x 位置排序
        const sorted = [...nodes].sort((a, b) => a.x - b.x);

        const first = sorted[0];
        const last = sorted[sorted.length - 1];
        const firstBounds = getNodeBounds(first);
        const lastBounds = getNodeBounds(last);

        // 计算总可用空间
        const totalWidth = lastBounds.right - firstBounds.left;
        const objectsWidth = sorted.reduce((sum, n) => sum + (n.width ?? 0), 0);
        const gap = (totalWidth - objectsWidth) / (sorted.length - 1);

        let currentX = firstBounds.left;
        sorted.forEach(n => {
            n.x = currentX;
            currentX += (n.width ?? 0) + gap;
        });
        this.snapshot();
    }

    // 垂直均匀分布
    distributeVertical() {
        const nodes = this.getSelectedNodes();
        if (nodes.length < 3) return;

        const sorted = [...nodes].sort((a, b) => a.y - b.y);

        const first = sorted[0];
        const last = sorted[sorted.length - 1];
        const firstBounds = getNodeBounds(first);
        const lastBounds = getNodeBounds(last);

        const totalHeight = lastBounds.bottom - firstBounds.top;
        const objectsHeight = sorted.reduce((sum, n) => sum + (n.height ?? 0), 0);
        const gap = (totalHeight - objectsHeight) / (sorted.length - 1);

        let currentY = firstBounds.top;
        sorted.forEach(n => {
            n.y = currentY;
            currentY += (n.height ?? 0) + gap;
        });
        this.snapshot();
    }

    // =========================================================
    // 组合工具 (Grouping Tools)
    // =========================================================

    groupSelectedNodes() {
        if (this.selectedNodeIds.length < 2) return;

        const nodesToGroup = this.getSelectedNodes();
        const bounds = getGroupBounds(nodesToGroup);
        if (!bounds) return;

        // 1. 创建新组合
        const groupId = uuidv4();
        const group: PrismNode = {
            id: groupId,
            type: 'group',
            x: bounds.left,
            y: bounds.top,
            width: bounds.width,
            height: bounds.height,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
            visible: true,
            zIndex: Math.max(...nodesToGroup.map((n) => n.zIndex)),
            children: nodesToGroup.map((n) => ({
                ...n,
                x: n.x - bounds.left,
                y: n.y - bounds.top
            }))
        };

        // 2. 从原始列表中删除成员，加入组合
        const idsToRemove = new Set(this.selectedNodeIds);
        this.currentSlide.nodes = this.currentSlide.nodes.filter((n) => !idsToRemove.has(n.id));
        this.currentSlide.nodes.push(group);

        // 3. 选中新组合
        this.selectedNodeIds = [groupId];
        this.snapshot();
    }

    ungroupSelectedNodes() {
        if (this.selectedNodeIds.length === 0) return;

        let changed = false;
        const finalNodes: PrismNode[] = [];
        const newSelectedIds: string[] = [];

        // 遍历所有节点，展开选中的 group
        this.currentSlide.nodes.forEach((node) => {
            if (this.selectedNodeIds.includes(node.id) && node.type === 'group') {
                changed = true;
                // 将子元素坐标转换回全局
                const children = node.children.map((child: any) => ({
                    ...child,
                    x: child.x + node.x,
                    y: child.y + node.y,
                    zIndex: node.zIndex
                }));
                finalNodes.push(...children);
                children.forEach((c: any) => newSelectedIds.push(c.id));
            } else {
                finalNodes.push(node);
                if (this.selectedNodeIds.includes(node.id)) {
                    newSelectedIds.push(node.id);
                }
            }
        });

        if (changed) {
            this.currentSlide.nodes = finalNodes;
            this.selectedNodeIds = newSelectedIds;
            this.snapshot();
        }
    }

    // =========================================================
    // 工厂方法 (Factory Methods)
    // =========================================================

    private createBaseNode<T extends PrismNode['type']>(
        type: T,
        x?: number,
        y?: number
    ): Omit<Extract<PrismNode, { type: T }>, 'fill' | 'cornerRadius' | 'content' | 'fontSize'> {
        const width = 200;
        const height = type === 'text' ? 50 : 200; // Text default height is smaller

        // 如果没有传入坐标，默认居中
        const finalX = x ?? (this.project.width - width) / 2;
        const finalY = y ?? (this.project.height - height) / 2;

        return {
            id: uuidv4(),
            type,
            x: finalX,
            y: finalY,
            width,
            height,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
            visible: true,
            // 新物体默认在最上层
            zIndex: (this.currentSlide.nodes.length > 0 ? Math.max(...this.currentSlide.nodes.map(n => n.zIndex)) : 0) + 1
        } as any; // Cast 'as any' here because Omit/Extract with generics can be tricky for TS to verify internally within the function, while providing perfect types to callers.
    }

    // 添加一个新的矩形
    addRect(x?: number, y?: number) {
        const base = this.createBaseNode('rect', x, y);
        const newRect: PrismNode = {
            ...base,
            fill: '#ef4444', // 红色
            cornerRadius: 20,
        };

        this.currentSlide.nodes.push(newRect);
        this.selectedNodeIds = [newRect.id];
        this.activeTool = 'select'; // 添加完后自动切回选择模式

        this.snapshot();
    }

    // 添加一个新的圆形
    addCircle(x?: number, y?: number) {
        const base = this.createBaseNode('circle', x, y);
        const newCircle: PrismNode = {
            ...base,
            fill: '#3b82f6', // 蓝色
        };

        this.currentSlide.nodes.push(newCircle);
        this.selectedNodeIds = [newCircle.id];
        this.activeTool = 'select';

        this.snapshot();
    }

    // 添加新的文本
    addText(x?: number, y?: number) {
        const base = this.createBaseNode('text', x, y);
        const newText: PrismNode = {
            ...base,
            content: 'Hello World',
            fontSize: 48,
            fill: '#ffffff',
        };

        this.currentSlide.nodes.push(newText);
        this.selectedNodeIds = [newText.id];
        this.activeTool = 'select';

        this.snapshot();
    }

    // =========================================================
    // 时间轴控制方法
    // =========================================================

    togglePlay() {
        this.isPlaying = !this.isPlaying;
    }

    toggleLoop() {
        this.isLooping = !this.isLooping;
    }

    setPlayheadPosition(time: number) {
        this.playheadPosition = Math.max(0, Math.min(time, this.duration));
        this.currentTime = this.playheadPosition;
    }

    setDuration(duration: number) {
        this.duration = Math.max(1, duration);
        if (this.playheadPosition > this.duration) {
            this.playheadPosition = this.duration;
        }
    }

    // =========================================================
    // 动画管理 (Animation Management)
    // =========================================================

    setViewMode(mode: 'design' | 'animate') {
        this.viewMode = mode;
        if (mode === 'animate') {
            this.activeTool = 'select'; // 动画模式下强制切到选择工具
        }
    }

    addAnimation(nodeId: string, type: string = 'fade-in', settings: Record<string, any> = {}) {
        const node = this.findNodeById(nodeId);
        if (!node) return;

        const newAnim: PrismAnimation = {
            id: uuidv4(),
            type,
            startTime: this.playheadPosition,
            duration: 1,
            easing: 'ease-out',
            settings: { ...settings }
        };

        if (!node.animations) node.animations = [];
        node.animations.push(newAnim);
        this.snapshot();
    }

    removeAnimation(nodeId: string, animId: string) {
        const node = this.findNodeById(nodeId);
        if (!node || !node.animations) return;

        node.animations = node.animations.filter((a: PrismAnimation) => a.id !== animId);
        this.snapshot();
    }

    updateAnimation(nodeId: string, animId: string, props: Partial<PrismAnimation>) {
        const node = this.findNodeById(nodeId);
        if (!node || !node.animations) return;

        const anim = node.animations.find((a: PrismAnimation) => a.id === animId);
        if (anim) {
            Object.assign(anim, props);
            // 这里不一定每次都 snapshot，取决于是否是实时拖拽
        }
    }

    /**
     * 获取节点在特定时间的动画状态
     * 核心逻辑：从 base 状态出发，叠加所有起作用的动画
     */
    getAnimatedNode(node: PrismNode, time: number): PrismNode {
        if (!node.animations || node.animations.length === 0) return node;

        // 克隆 base 状态
        let animatedNode = { ...node };

        // 排序动画（按 startTime）
        const anims = [...node.animations].sort((a, b) => a.startTime - b.startTime);

        anims.forEach(anim => {
            const { startTime, duration, type, easing, settings } = anim;

            // 计算进度 t (0 到 1)
            let t = 0;
            if (time < startTime) {
                t = 0;
            } else if (time > startTime + duration) {
                t = 1;
            } else {
                t = (time - startTime) / duration;
            }

            // 应用 Easing
            const easedT = ease[easing]?.(t) ?? t;

            // 根据类型应用动画逻辑
            switch (type) {
                case 'fade-in':
                    animatedNode.opacity = node.opacity * easedT;
                    break;
                case 'fade-out':
                    animatedNode.opacity = node.opacity * (1 - easedT);
                    break;
                case 'slide-in':
                case 'slide-out': {
                    const isOut = type === 'slide-out';
                    const direction = settings.direction || (isOut ? 'right' : 'left');
                    const distance = settings.distance || 100;
                    const factor = isOut ? easedT : (1 - easedT);

                    if (direction === 'left') animatedNode.x = node.x - distance * factor;
                    if (direction === 'right') animatedNode.x = node.x + distance * factor;
                    if (direction === 'top') animatedNode.y = node.y - distance * factor;
                    if (direction === 'bottom') animatedNode.y = node.y + distance * factor;

                    animatedNode.opacity = isOut ? node.opacity * (1 - easedT) : node.opacity * easedT;
                    break;
                }
                case 'scale-in':
                case 'scale-out': {
                    const isOut = type === 'scale-out';
                    const mode = settings.mode || (isOut ? 'shrink' : 'grow');
                    let scaleFactor = 1;
                    if (mode === 'grow') {
                        scaleFactor = isOut ? (1 + 0.5 * easedT) : easedT;
                    } else if (mode === 'shrink') {
                        scaleFactor = isOut ? (1 - easedT) : (1.5 - 0.5 * easedT);
                    }
                    animatedNode.scaleX = node.scaleX * scaleFactor;
                    animatedNode.scaleY = node.scaleY * scaleFactor;
                    animatedNode.opacity = isOut ? node.opacity * (1 - easedT) : node.opacity * easedT;
                    break;
                }
                case 'spin-in':
                case 'spin-out': {
                    const isOut = type === 'spin-out';
                    const deg = isOut ? 360 : -360;
                    animatedNode.rotation = node.rotation + (deg * (isOut ? easedT : (1 - easedT)));
                    animatedNode.scaleX = node.scaleX * (isOut ? (1 - easedT) : easedT);
                    animatedNode.scaleY = node.scaleY * (isOut ? (1 - easedT) : easedT);
                    animatedNode.opacity = isOut ? node.opacity * (1 - easedT) : node.opacity * easedT;
                    break;
                }
                case 'twist-in':
                case 'twist-out': {
                    const isOut = type === 'twist-out';
                    const deg = isOut ? 90 : -90;
                    animatedNode.rotation = node.rotation + (deg * (isOut ? easedT : (1 - easedT)));
                    animatedNode.scaleX = node.scaleX * (isOut ? (1 - easedT) : easedT);
                    animatedNode.scaleY = node.scaleY * (isOut ? (1 - easedT) : easedT);
                    animatedNode.opacity = isOut ? node.opacity * (1 - easedT) : node.opacity * easedT;
                    break;
                }
                case 'move-scale-in':
                    animatedNode.y = node.y + (50 * (1 - easedT));
                    animatedNode.scaleX = node.scaleX * easedT;
                    animatedNode.scaleY = node.scaleY * easedT;
                    animatedNode.opacity = node.opacity * easedT;
                    break;
                case 'move': {
                    const dx = settings.dx || 0;
                    const dy = settings.dy || 0;
                    animatedNode.x = node.x + dx * easedT;
                    animatedNode.y = node.y + dy * easedT;
                    break;
                }
            }
        });

        return animatedNode;
    }

    /**
     * 获取当前幻灯片所有节点的动画后状态
     */
    get animatedNodes(): PrismNode[] {
        return this.currentSlide.nodes.map(node => this.getAnimatedNode(node, this.playheadPosition));
    }
}

// 导出单例，这就相当于全局唯一的 store
export const editor = new EditorStore();