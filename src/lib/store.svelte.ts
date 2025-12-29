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
                        x: 640 - 100, // 居中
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
                        zIndex: 0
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
    
    // 当前选中的是第几页 PPT
    currentSlideIndex = $state(0);
    
    // 当前选中的物体 ID (如果是 null 代表没选中)
    selectedNodeId = $state<string | null>(null);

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
    }

    // 删除一页
    deleteSlide(index: number) {
        // 保护机制：至少保留一页
        if (this.project.slides.length <= 1) return;

        // 核心删除逻辑
        this.project.slides.splice(index, 1);

        // 修正当前页码
        // 如果删的是当前页，或者删的是前面的页，都需要调整 index
        if (this.currentSlideIndex >= index) {
            this.currentSlideIndex = Math.max(0, this.currentSlideIndex - 1);
        }
        this.selectedNodeId = null;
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
        // 1. 从当前页的 nodes 数组中移除它
        this.currentSlide.nodes = this.currentSlide.nodes.filter(n => n.id !== id);

        // 2. 如果删除的正是当前选中的，记得取消选中状态
        if (this.selectedNodeId === id) {
            this.selectedNodeId = null;
        }
    }

    // 修改任意物体的属性
    updateNode(nodeId: string, props: Partial<PrismNode>) {
        const node = this.currentSlide.nodes.find(n => n.id === nodeId);
        if (node) {
            Object.assign(node, props);
        }
    }

    // 添加一个新的矩形
    addRect() {
        const newRect: PrismNode = {
            id: uuidv4(),
            type: 'rect',
            x: 640 - 75, // 在画面中心创建
            y: 360 - 75,
            width: 150,
            height: 150,
            fill: '#ef4444', // 红色
            cornerRadius: 10,
            rotation: 0,
            scaleX: 1, scaleY: 1,
            opacity: 1, visible: true, zIndex: 1
        };
        // Svelte 5 数组的 push 也是响应式的
        this.currentSlide.nodes.push(newRect);
        // 添加后自动选中
        this.selectedNodeId = newRect.id;
    }
}

// 导出单例，这就相当于全局唯一的 store
export const editor = new EditorStore();