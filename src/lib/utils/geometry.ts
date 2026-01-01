import type { PrismNode } from '../schema';

export interface NodeBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
  centerX: number;
  centerY: number;
  width: number;
  height: number;
}

/**
 * Calculates the bounding box for a given PrismNode.
 */
export function getNodeBounds(node: Partial<PrismNode> & { x: number; y: number }): NodeBounds {
  const w = node.width ?? 0;
  const h = node.height ?? 0;
  return {
    left: node.x,
    top: node.y,
    right: node.x + w,
    bottom: node.y + h,
    centerX: node.x + w / 2,
    centerY: node.y + h / 2,
    width: w,
    height: h
  };
}

/**
 * Calculates the aggregate bounding box for a collection of nodes.
 */
export function getGroupBounds(nodes: PrismNode[]): NodeBounds | null {
  if (nodes.length === 0) return null;

  const bounds = nodes.map(n => getNodeBounds(n));
  const left = Math.min(...bounds.map(b => b.left));
  const right = Math.max(...bounds.map(b => b.right));
  const top = Math.min(...bounds.map(b => b.top));
  const bottom = Math.max(...bounds.map(b => b.bottom));

  return {
    left,
    top,
    right,
    bottom,
    centerX: (left + right) / 2,
    centerY: (top + bottom) / 2,
    width: right - left,
    height: bottom - top
  };
}
