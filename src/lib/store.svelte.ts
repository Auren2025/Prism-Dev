import { v4 as uuidv4 } from 'uuid';
import type { PrismProject, PrismNode, PrismSlide } from './schema';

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
    // 这里的策略是：每次操作前/后保存整个 project 的快照
    // 为了性能，生产环境通常只存 Diff，但 MVP 阶段深拷贝够用了
    history: PrismProject[] = [];
    historyIndex = -1; // -1 表示没有历史，或者当前是最新的

    // 当前选中的是第几页 PPT
    currentSlideIndex = $state(0);

    // 当前选中的物体 ID (如果是 null 代表没选中)
    selectedNodeId = $state<string | null>(null);
    // 3. 工具栏状态
    activeTool = $state<'select' | 'rect' | 'circle' | 'text'>('select');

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
        const stateClone = structuredClone($state.snapshot(this.project));
        this.history.push(stateClone);
        this.historyIndex++;

        // 限制历史长度（例如 50 步）
        if (this.history.length > 50) {
            this.history.shift();
            this.historyIndex--;
        }
    }

    undo() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            this.project = structuredClone(this.history[this.historyIndex]);
            // 恢复后可能 selection 对应的 ID 不存在了，保险起见取消选中
            // 或者更高级的做法是把 selection 也存进 history
            this.selectedNodeId = null;
        }
    }

    redo() {
        if (this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            this.project = structuredClone(this.history[this.historyIndex]);
            this.selectedNodeId = null;
        }
    }

    setActiveTool(tool: 'select' | 'rect' | 'circle' | 'text') {
        this.activeTool = tool;
        // 切换工具时取消选中，以免误操作
        if (tool !== 'select') {
            this.selectedNodeId = null;
        }
    }

    // 2. 衍生状态 (Getters)
    get currentSlide(): PrismSlide {
        return this.project.slides[this.currentSlideIndex];
    }

    // =========================================================
    // 幻灯片管理 (Slide Actions)
    // =========================================================

    // 切换当前页
    selectSlide(index: number) {
        if (index >= 0 && index < this.project.slides.length) {
            this.currentSlideIndex = index;
            this.selectedNodeId = null; // 切页时取消选中物体
        }
    }

    // 新增一页
    addSlide() {
        this.snapshot(); // Record state before change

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
        this.selectedNodeId = null;

        this.snapshot(); // Record state after change
    }

    // 删除一页
    deleteSlide(index: number) {
        // 保护机制：至少保留一页
        if (this.project.slides.length <= 1) return;

        this.snapshot();

        // 核心删除逻辑
        this.project.slides.splice(index, 1);

        // 修正当前页码
        if (this.currentSlideIndex >= index) {
            this.currentSlideIndex = Math.max(0, this.currentSlideIndex - 1);
        }
        this.selectedNodeId = null;

        this.snapshot();
    }

    // =========================================================
    // 物体管理 (Node Actions)
    // =========================================================

    // 选中/取消选中
    selectNode(id: string | null) {
        this.selectedNodeId = id;
    }

    // 删除指定 ID 的物体
    deleteNode(id: string) {
        this.snapshot();

        this.currentSlide.nodes = this.currentSlide.nodes.filter(n => n.id !== id);
        if (this.selectedNodeId === id) {
            this.selectedNodeId = null;
        }

        this.snapshot();
    }

    // 修改任意物体的属性
    updateNode(nodeId: string, props: Partial<PrismNode>, recordHistory = false) {
        const node = this.currentSlide.nodes.find(n => n.id === nodeId);
        if (node) {
            // 如果需要记录历史（比如拖拽结束时），则先快照
            if (recordHistory) this.snapshot();

            Object.assign(node, props);

            if (recordHistory) this.snapshot();
        }
    }

    // 这里的 updateNode 通常用于实时拖拽（不频繁 snapshot），
    // 应该提供一个 separate method 比如 `commitNodeChange` 或者让调用者手动 snapshot

    // =========================================================
    // 层级管理 (Layer Management)
    // =========================================================

    bringToFront(id: string) {
        const nodes = this.currentSlide.nodes;
        const index = nodes.findIndex(n => n.id === id);
        if (index === -1) return;

        this.snapshot();

        // 算法：找到当前最大的 zIndex，+1
        const maxZ = Math.max(...nodes.map(n => n.zIndex), 0);
        nodes[index].zIndex = maxZ + 1;

        // 可选：重新归一化 zIndex，防止无限增长，但在 JS 里其实无所谓
        this.reorderZIndices();

        this.snapshot();
    }

    sendToBack(id: string) {
        const nodes = this.currentSlide.nodes;
        const index = nodes.findIndex(n => n.id === id);
        if (index === -1) return;

        this.snapshot();

        // 算法：找到当前最小的 zIndex，-1
        const minZ = Math.min(...nodes.map(n => n.zIndex), 0);
        nodes[index].zIndex = minZ - 1;

        this.reorderZIndices();

        this.snapshot();
    }

    // 重新让 zIndex 变得连续有序 (0, 1, 2...)
    // 这样可以避免数字过大或过小，也方便管理
    private reorderZIndices() {
        // 按当前 zIndex 从小到大排序
        const sorted = [...this.currentSlide.nodes].sort((a, b) => a.zIndex - b.zIndex);
        // 重新赋值
        sorted.forEach((node, i) => {
            node.zIndex = i;
        });
        // 注意：这里没有改变 nodes 数组的顺序，只改变了属性
        // 但为了严谨，可能需要同步更新 nodes 数组的顺序吗？
        // schema 里 nodes 是数组，渲染顺序通常由 nodes 的顺序决定 OR zIndex 决定。
        // PixiJS 的 sortableChildren = true 依赖 zIndex。
        // 所以我们只需要改 zIndex 即可。
    }

    // =========================================================
    // 工厂方法 (Factory Methods)
    // =========================================================

    private createBaseNode(type: PrismNode['type'], x?: number, y?: number): any {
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
        };
    }

    // 添加一个新的矩形
    addRect(x?: number, y?: number) {
        this.snapshot();

        const base = this.createBaseNode('rect', x, y);
        const newRect: PrismNode = {
            ...base,
            fill: '#ef4444', // 红色
            cornerRadius: 20,
        };

        this.currentSlide.nodes.push(newRect);
        this.selectedNodeId = newRect.id;
        this.activeTool = 'select'; // 添加完后自动切回选择模式

        this.snapshot();
    }

    // 添加一个新的圆形
    addCircle(x?: number, y?: number) {
        this.snapshot();

        const base = this.createBaseNode('circle', x, y);
        const newCircle: PrismNode = {
            ...base,
            fill: '#3b82f6', // 蓝色
        };

        this.currentSlide.nodes.push(newCircle);
        this.selectedNodeId = newCircle.id;
        this.activeTool = 'select';

        this.snapshot();
    }

    // 添加新的文本
    addText(x?: number, y?: number) {
        this.snapshot();

        const base = this.createBaseNode('text', x, y);
        const newText: PrismNode = {
            ...base,
            content: 'Hello World',
            fontSize: 48,
            fill: '#ffffff',
        };

        this.currentSlide.nodes.push(newText);
        this.selectedNodeId = newText.id;
        this.activeTool = 'select';

        this.snapshot();
    }
}

// 导出单例，这就相当于全局唯一的 store
export const editor = new EditorStore();