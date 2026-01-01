import * as PIXI from 'pixi.js';
import type { editor as EditorStoreInstance } from '$lib/store.svelte';
import type { SnapManager } from './SnapManager';
import type { PrismNode } from '$lib/schema';
import { getNodeBounds } from '$lib/utils/geometry';

export enum DragMode {
  None,
  Move,
  Resize,
  Rotate,
  Marquee
}

export class InteractionManager {
  public dragMode = DragMode.None;
  public dragTargetId: string | null = null;
  public activeHandle: string | null = null;
  public dragStartPos = new PIXI.Point(0, 0);
  public startNodeStates = new Map<string, any>();

  constructor(
    private editor: typeof EditorStoreInstance,
    private snapManager: SnapManager,
    private app: PIXI.Application,
    private slideContainer: PIXI.Container,
    private transformerGraphic: PIXI.Graphics,
    private marqueeGraphic: PIXI.Graphics,
    private guidesGraphic: PIXI.Graphics,
    private viewMap: Map<string, any>
  ) { }

  public getHandleAtLocalPoint(
    localPoint: { x: number; y: number },
    width: number,
    height: number
  ): string | null {
    if (this.editor.selectedNodeIds.length !== 1) return null;
    const handleSize = 8 / this.slideContainer.scale.x;
    const halfW = width / 2;
    const halfH = height / 2;

    const check = (hx: number, hy: number) => {
      return (
        localPoint.x > hx - handleSize &&
        localPoint.x < hx + handleSize &&
        localPoint.y > hy - handleSize &&
        localPoint.y < hy + handleSize
      );
    };

    if (check(-halfW, -halfH)) return 'nw';
    if (check(halfW, -halfH)) return 'ne';
    if (check(halfW, halfH)) return 'se';
    if (check(-halfW, halfH)) return 'sw';
    if (check(0, -halfH)) return 'n';
    if (check(halfW, 0)) return 'e';
    if (check(0, halfH)) return 's';
    if (check(-halfW, 0)) return 'w';
    if (check(0, -halfH - 20 / this.slideContainer.scale.x)) return 'rotate';

    return null;
  }

  public handleNodePointerDown(childNode: PrismNode, e: PIXI.FederatedPointerEvent) {
    if (this.editor.activeTool !== 'select') return;

    e.stopPropagation();

    // 关键改动：如果点击的是组合内部的元素，自动向上查找顶层组合
    const node = this.editor.getTopLevelNode(childNode.id);
    if (!node) return;

    const isSelected = this.editor.selectedNodeIds.includes(node.id);

    if (e.shiftKey || e.ctrlKey) {
      if (isSelected) {
        this.editor.selectedNodeIds = this.editor.selectedNodeIds.filter((id) => id !== node.id);
      } else {
        this.editor.selectedNodeIds = [...this.editor.selectedNodeIds, node.id];
      }
    } else {
      if (!isSelected) {
        this.editor.selectNode(node.id);
      }
    }

    // If still not selected (e.g. just deselected), return
    if (!this.editor.selectedNodeIds.includes(node.id)) return;

    // Prepare for dragging
    this.dragMode = DragMode.Move;
    this.dragTargetId = node.id;
    this.dragStartPos.copyFrom(this.slideContainer.toLocal(e.global));
    this.startNodeStates.clear();

    this.editor.selectedNodeIds.forEach((id) => {
      const n = this.editor.findNodeById(id);
      if (n) {
        this.startNodeStates.set(id, {
          ...n,
          width: n.width ?? 0,
          height: n.height ?? 0
        });
      }
    });

    // Initialize snap manager
    this.snapManager.startDrag(
      this.editor.currentSlide.nodes.filter((n) => !this.editor.selectedNodeIds.includes(n.id)),
      this.editor.project.width,
      this.editor.project.height
    );
  }

  public handlePointerDown(e: PIXI.FederatedPointerEvent, nodeLayer: PIXI.Container, bgElements: Set<any>) {
    const globalPos = e.global;

    if (this.editor.activeTool !== 'select') {
      if (bgElements.has(e.target)) {
        const localPos = nodeLayer.toLocal(globalPos);
        if (this.editor.activeTool === 'rect') this.editor.addRect(localPos.x, localPos.y);
        else if (this.editor.activeTool === 'circle') this.editor.addCircle(localPos.x, localPos.y);
        else if (this.editor.activeTool === 'text') this.editor.addText(localPos.x, localPos.y);
      }
      return;
    }

    // Handle handle interaction
    if (this.editor.selectedNodeIds.length === 1) {
      const nodeId = this.editor.selectedNodeIds[0];
      const node = this.editor.currentSlide.nodes.find((n) => n.id === nodeId);
      const view = this.viewMap.get(nodeId);
      if (node && view) {
        const localPos = this.transformerGraphic.toLocal(globalPos);
        const w = node.type === 'text' ? view.width : (node.width ?? 0) * node.scaleX;
        const h = node.type === 'text' ? view.height : (node.height ?? 0) * node.scaleY;

        const handle = this.getHandleAtLocalPoint(localPos, w, h);
        if (handle) {
          this.dragMode = handle === 'rotate' ? DragMode.Rotate : DragMode.Resize;
          this.activeHandle = handle;
          this.dragTargetId = nodeId;
          this.dragStartPos.copyFrom(this.slideContainer.toLocal(globalPos));
          this.startNodeStates.clear();
          this.startNodeStates.set(nodeId, {
            ...node,
            width: node.width ?? 0,
            height: node.height ?? 0
          });
          e.stopPropagation();
          return;
        }
      }
    }

    if (bgElements.has(e.target)) {
      this.dragMode = DragMode.Marquee;
      this.dragStartPos.copyFrom(this.slideContainer.toLocal(globalPos));
      if (!e.shiftKey && !e.ctrlKey) {
        this.editor.selectNode(null);
      }
    }
  }

  public handleMove(currentPos: PIXI.Point) {
    if (this.dragMode === DragMode.None) return;

    const deltaX = currentPos.x - this.dragStartPos.x;
    const deltaY = currentPos.y - this.dragStartPos.y;

    if (this.dragMode === DragMode.Marquee) {
      this.updateMarquee(currentPos);
    } else if (this.dragMode === DragMode.Move && this.dragTargetId) {
      this.handleMoveDrag(deltaX, deltaY);
    } else if (this.dragMode === DragMode.Resize && this.dragTargetId && this.activeHandle) {
      this.handleResizeDrag(deltaX, deltaY);
    } else if (this.dragMode === DragMode.Rotate && this.dragTargetId) {
      this.handleRotateDrag(currentPos);
    }
  }

  private updateMarquee(currentPos: PIXI.Point) {
    if (!this.marqueeGraphic) return;
    this.marqueeGraphic.clear();
    const x = Math.min(this.dragStartPos.x, currentPos.x);
    const y = Math.min(this.dragStartPos.y, currentPos.y);
    const w = Math.abs(currentPos.x - this.dragStartPos.x);
    const h = Math.abs(currentPos.y - this.dragStartPos.y);
    this.marqueeGraphic.rect(x, y, w, h);
    this.marqueeGraphic.fill({ color: 0x3b82f6, alpha: 0.1 });
    this.marqueeGraphic.stroke({ width: 1 / this.slideContainer.scale.x, color: 0x3b82f6 });
  }

  private handleMoveDrag(deltaX: number, deltaY: number) {
    const primaryState = this.startNodeStates.get(this.dragTargetId!);
    if (!primaryState) return;

    const result = this.snapManager.snap(
      primaryState.x + deltaX,
      primaryState.y + deltaY,
      primaryState.width,
      primaryState.height
    );
    const finalDeltaX = result.x - primaryState.x;
    const finalDeltaY = result.y - primaryState.y;

    this.editor.selectedNodeIds.forEach((id) => {
      const state = this.startNodeStates.get(id);
      if (state) {
        this.editor.updateNode(id, { x: state.x + finalDeltaX, y: state.y + finalDeltaY });
      }
    });

    this.drawGuides(result.guides);
  }

  private drawGuides(guides: any[]) {
    if (!this.guidesGraphic) return;
    this.guidesGraphic.clear();
    if (guides.length > 0) {
      const guideColor = 0xff00ff;
      const projectH = this.editor.project.height;
      const projectW = this.editor.project.width;
      guides.forEach((g) => {
        this.guidesGraphic.beginPath();
        if (g.type === 'v') {
          this.guidesGraphic.moveTo(g.pos, -500);
          this.guidesGraphic.lineTo(g.pos, projectH + 500);
        } else {
          this.guidesGraphic.moveTo(-500, g.pos);
          this.guidesGraphic.lineTo(projectW + 500, g.pos);
        }
        this.guidesGraphic.stroke({ width: 1 / this.slideContainer.scale.x, color: guideColor });
      });
    }
  }

  private handleResizeDrag(deltaX: number, deltaY: number) {
    const primaryState = this.startNodeStates.get(this.dragTargetId!);
    if (!primaryState) return;

    const rad = primaryState.rotation * (Math.PI / 180);
    const cos = Math.cos(-rad);
    const sin = Math.sin(-rad);

    const localDeltaX = deltaX * cos - deltaY * sin;
    const localDeltaY = deltaX * sin + deltaY * cos;

    let dW = 0,
      dH = 0;
    if (this.activeHandle!.includes('e')) dW = localDeltaX;
    else if (this.activeHandle!.includes('w')) dW = -localDeltaX;
    if (this.activeHandle!.includes('s')) dH = localDeltaY;
    else if (this.activeHandle!.includes('n')) dH = -localDeltaY;

    const currentW = Math.max(10, primaryState.width + dW);
    const currentH = Math.max(10, primaryState.height + dH);

    let lShiftX = 0,
      lShiftY = 0;
    if (this.activeHandle!.includes('e')) lShiftX = (currentW - primaryState.width) / 2;
    else if (this.activeHandle!.includes('w')) lShiftX = -(currentW - primaryState.width) / 2;
    if (this.activeHandle!.includes('s')) lShiftY = (currentH - primaryState.height) / 2;
    else if (this.activeHandle!.includes('n')) lShiftY = -(currentH - primaryState.height) / 2;

    const cosR = Math.cos(rad);
    const sinR = Math.sin(rad);
    const wShiftX = lShiftX * cosR - lShiftY * sinR;
    const wShiftY = lShiftX * sinR + lShiftY * cosR;

    this.editor.updateNode(this.dragTargetId!, {
      width: currentW,
      height: currentH,
      x: primaryState.x + wShiftX + (primaryState.width - currentW) / 2,
      y: primaryState.y + wShiftY + (primaryState.height - currentH) / 2
    });
  }

  private handleRotateDrag(currentPos: PIXI.Point) {
    const primaryState = this.startNodeStates.get(this.dragTargetId!);
    if (!primaryState) return;
    const angle = Math.atan2(currentPos.y - primaryState.y, currentPos.x - primaryState.x);
    const startAngle = Math.atan2(this.dragStartPos.y - primaryState.y, this.dragStartPos.x - primaryState.x);
    const deltaAngle = angle - startAngle;
    const newRotation = (primaryState.rotation + deltaAngle * (180 / Math.PI)) % 360;
    this.editor.updateNode(this.dragTargetId!, { rotation: newRotation });
  }

  public handlePointerUp(currentPos: PIXI.Point, shiftKey: boolean, ctrlKey: boolean) {
    if (this.dragMode === DragMode.Marquee) {
      const minX = Math.min(this.dragStartPos.x, currentPos.x);
      const maxX = Math.max(this.dragStartPos.x, currentPos.x);
      const minY = Math.min(this.dragStartPos.y, currentPos.y);
      const maxY = Math.max(this.dragStartPos.y, currentPos.y);

      const selectedIds: string[] = shiftKey || ctrlKey ? [...this.editor.selectedNodeIds] : [];
      this.editor.currentSlide.nodes.forEach((node) => {
        const b = getNodeBounds(node);
        const intersects = b.left < maxX && b.right > minX && b.top < maxY && b.bottom > minY;
        if (intersects && !selectedIds.includes(node.id)) selectedIds.push(node.id);
      });
      this.editor.selectedNodeIds = selectedIds;
      if (this.marqueeGraphic) this.marqueeGraphic.clear();
    } else if (this.dragMode !== DragMode.None) {
      this.editor.snapshot();
    }

    this.dragMode = DragMode.None;
    this.dragTargetId = null;
    this.activeHandle = null;
    if (this.guidesGraphic) this.guidesGraphic.clear();
    this.snapManager.clear();
  }
}
