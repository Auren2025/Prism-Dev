// src/lib/store.svelte.ts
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
                        x: 640, // 画布中心
                        y: 360,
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
    // 只要修改这个对象的任何属性，UI 和 Pixi 画布都会自动更新
    project = $state<PrismProject>(createDefaultProject());
    
    // 当前选中的是第几页 PPT
    currentSlideIndex = $state(0);

    // 2. 衍生状态 (Getters)
    // Svelte 5 会自动追踪依赖，当 index 变化时，这里自动更新
    get currentSlide(): PrismSlide {
        return this.project.slides[this.currentSlideIndex];
    }

    // 3. 动作 (Actions) - 修改数据的方法

    // 修改任意物体的属性
    updateNode(nodeId: string, props: Partial<PrismNode>) {
        const node = this.currentSlide.nodes.find(n => n.id === nodeId);
        if (node) {
            Object.assign(node, props);
        }
    }

    // 添加一个新的矩形 (用于测试)
    addRect() {
        const newRect: PrismNode = {
            id: uuidv4(),
            type: 'rect',
            x: Math.random() * 800 + 200, // 随机位置
            y: Math.random() * 500 + 100,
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
    }
}

// 导出单例，这就相当于全局唯一的 store
export const editor = new EditorStore();