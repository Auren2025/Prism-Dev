// 统一定义输入框样式
export const INPUT_STYLE =
  'w-full rounded border border-neutral-700 bg-neutral-900 px-1 py-0.5 text-xs text-neutral-300 outline-none focus:border-blue-500 focus:bg-neutral-800 transition-colors';

export interface AnimationPreset {
  id: string;
  label: string;
  type: string;
  category: string;
  group: 'in' | 'out' | 'custom';
  settings?: Record<string, any>;
}

export const ANIMATION_PRESETS: AnimationPreset[] = [
  // IN Animations
  { id: 'fade-in', label: 'Fade in', type: 'fade-in', category: 'Fade', group: 'in' },
  { id: 'slide-in-left', label: 'Slide in', type: 'slide-in', category: 'Fade', group: 'in', settings: { direction: 'left' } },

  { id: 'grow-in', label: 'Grow in', type: 'scale-in', category: 'Scale', group: 'in', settings: { mode: 'grow' } },
  { id: 'shrink-in', label: 'Shrink in', type: 'scale-in', category: 'Scale', group: 'in', settings: { mode: 'shrink' } },
  { id: 'spin-in', label: 'Spin in', type: 'spin-in', category: 'Scale', group: 'in' },
  { id: 'twist-in', label: 'Twist in', type: 'twist-in', category: 'Scale', group: 'in' },
  { id: 'move-scale-in', label: 'Move & Scale in', type: 'move-scale-in', category: 'Scale', group: 'in' },

  { id: 'mask-in', label: 'Mask in', type: 'mask-reveal', category: 'Mask', group: 'in' },

  // OUT Animations
  { id: 'fade-out', label: 'Fade out', type: 'fade-out', category: 'Fade', group: 'out' },
  { id: 'slide-out-right', label: 'Slide out', type: 'slide-out', category: 'Fade', group: 'out', settings: { direction: 'right' } },

  // CUSTOM Animations
  { id: 'move', label: 'Move', type: 'move', category: 'Transform', group: 'custom' },
];
