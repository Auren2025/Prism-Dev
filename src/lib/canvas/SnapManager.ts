import type { PrismNode } from '$lib/schema';

export interface SnapGuide {
  type: 'v' | 'h';
  pos: number;
}

export interface SnapResult {
  x: number;
  y: number;
  guides: SnapGuide[];
}

export class SnapManager {
  private vCandidates: number[] = [];
  private hCandidates: number[] = [];
  private threshold = 5;

  constructor(threshold = 5) {
    this.threshold = threshold;
  }

  /**
   * Start a drag session: cache all possible snap lines from canvas and other nodes.
   * Call this ONCE when drag starts.
   */
  startDrag(otherNodes: PrismNode[], canvasWidth: number, canvasHeight: number) {
    const vSet = new Set<number>();
    const hSet = new Set<number>();

    // 1. Canvas Edges & Center
    vSet.add(0);
    vSet.add(canvasWidth / 2);
    vSet.add(canvasWidth);
    hSet.add(0);
    hSet.add(canvasHeight / 2);
    hSet.add(canvasHeight);

    // 2. Other Nodes
    for (const node of otherNodes) {
      if (!node.visible) continue;

      const nx = node.x;
      const ny = node.y;
      const nw = node.width ?? 0;
      const nh = node.height ?? 0;

      // Vertical Lines (X axis)
      vSet.add(nx);           // Left
      vSet.add(nx + nw / 2);  // Center
      vSet.add(nx + nw);      // Right

      // Horizontal Lines (Y axis)
      hSet.add(ny);           // Top
      hSet.add(ny + nh / 2);  // Center
      hSet.add(ny + nh);      // Bottom
    }

    // Convert to sorted arrays for consistent iteration
    this.vCandidates = [...vSet].sort((a, b) => a - b);
    this.hCandidates = [...hSet].sort((a, b) => a - b);
  }

  /**
   * Calculate the snapped position for a target rect.
   * Call this heavily in pointermove.
   */
  snap(x: number, y: number, w: number, h: number): SnapResult {
    const guides: SnapGuide[] = [];
    let finalX = x;
    let finalY = y;

    // --- Vertical Snap (X) ---
    let minDiffV = this.threshold + 1;
    let snapV: { lineVal: number, myOffset: number } | null = null;

    // Target's key points to align: Left, Center, Right
    const vPoints = [
      { offset: 0 },          // Left
      { offset: w / 2 },      // Center
      { offset: w }           // Right
    ];

    // Find nearest candidate
    for (const lineVal of this.vCandidates) {
      for (const pt of vPoints) {
        const currentVal = x + pt.offset;
        const diff = Math.abs(currentVal - lineVal);
        if (diff < minDiffV) {
          minDiffV = diff;
          snapV = { lineVal, myOffset: pt.offset };
        }
      }
    }

    if (snapV) {
      finalX = snapV.lineVal - snapV.myOffset;
      guides.push({ type: 'v', pos: snapV.lineVal });
    }

    // --- Horizontal Snap (Y) ---
    let minDiffH = this.threshold + 1;
    let snapH: { lineVal: number, myOffset: number } | null = null;

    const hPoints = [
      { offset: 0 },          // Top
      { offset: h / 2 },      // Center
      { offset: h }           // Bottom
    ];

    for (const lineVal of this.hCandidates) {
      for (const pt of hPoints) {
        const currentVal = y + pt.offset;
        const diff = Math.abs(currentVal - lineVal);
        if (diff < minDiffH) {
          minDiffH = diff;
          snapH = { lineVal, myOffset: pt.offset };
        }
      }
    }

    if (snapH) {
      finalY = snapH.lineVal - snapH.myOffset;
      guides.push({ type: 'h', pos: snapH.lineVal });
    }

    return { x: finalX, y: finalY, guides };
  }

  clear() {
    this.vCandidates = [];
    this.hCandidates = [];
  }
}
