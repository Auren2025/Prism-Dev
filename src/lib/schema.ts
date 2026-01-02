// src/lib/schema.ts
import { z } from 'zod';

// ---------------------------------------------------------
// 0. 动画基因：定义时间轴上的动作
// ---------------------------------------------------------
export const EasingSchema = z.enum([
  'linear',
  'ease-in',
  'ease-out',
  'ease-in-out',
  'back-in',
  'back-out',
  'elastic-in',
  'elastic-out',
]);

export const AnimationSchema = z.object({
  id: z.string().uuid(),
  type: z.string(), // e.g., "fade-in", "slide-in", "move", "scale"
  startTime: z.number(), // 以秒为单位
  duration: z.number(), // 以秒为单位
  easing: EasingSchema.default('ease-out'),
  settings: z.record(z.string(), z.any()).default({}), // 动画特定的配置，如方向、位移值等
});

export type PrismAnimation = z.infer<typeof AnimationSchema>;

// ---------------------------------------------------------
// 1. 基础基因：所有物体共有的属性 (Transform)
// ---------------------------------------------------------
const TransformSchema = z.object({
  id: z.string().uuid(), // 核心：唯一身份ID，用于识别 Magic Move
  x: z.number(),
  y: z.number(),
  rotation: z.number().default(0),
  scaleX: z.number().default(1),
  scaleY: z.number().default(1),
  opacity: z.number().min(0).max(1).default(1),
  visible: z.boolean().default(true),
  zIndex: z.number().default(0),
  animations: z.array(AnimationSchema).default([]), // 该物体的动画列表
});

// ---------------------------------------------------------
// 2. 物体基因：具体的形状定义
// ---------------------------------------------------------

// 矩形 (Rectangle)
export const RectSchema = TransformSchema.extend({
  type: z.literal('rect'),
  width: z.number(),
  height: z.number(),
  fill: z.string(), // 颜色 hex, e.g. "#FF0000"
  cornerRadius: z.number().default(0),
});

// 文本 (Text) - 预留给未来使用
export const TextSchema = TransformSchema.extend({
  type: z.literal('text'),
  content: z.string(),
  fontSize: z.number().default(24),
  fill: z.string(),
  width: z.number().default(100),
  height: z.number().default(100),
});

// 圆形 (Circle)
export const CircleSchema = TransformSchema.extend({
  type: z.literal('circle'),
  width: z.number(),
  height: z.number(),
  fill: z.string(),
});

// ---------------------------------------------------------
// 3. 聚合基因：所有可能的物体类型
// ---------------------------------------------------------

// 分组 (Group)
export const GroupSchema: z.ZodType<any> = TransformSchema.extend({
  type: z.literal('group'),
  width: z.number(),
  height: z.number(),
  children: z.array(z.lazy(() => NodeSchema)),
});

// ---------------------------------------------------------
// 3. 聚合基因：所有可能的物体类型
// ---------------------------------------------------------
export const NodeSchema: z.ZodType<any> = z.union([
  RectSchema,
  TextSchema,
  CircleSchema,
  GroupSchema,
]);

// ---------------------------------------------------------
// 4. 场景基因：幻灯片 (Slide)
// ---------------------------------------------------------
export const SlideSchema = z.object({
  id: z.string().uuid(),
  index: z.number(),
  background: z.string().default('#1a1b1e'), // 默认深色背景
  nodes: z.array(NodeSchema), // 这一页包含的物体列表
  note: z.string().optional(), // 给 AI 看的备注
});

// ---------------------------------------------------------
// 5. 最终产物：项目 (Project)
// ---------------------------------------------------------
export const ProjectSchema = z.object({
  version: z.literal('1.0'),
  name: z.string(),
  width: z.number().default(1920),
  height: z.number().default(1080),
  slides: z.array(SlideSchema),
});

// ---------------------------------------------------------
// 导出 TypeScript 类型 (供代码使用)
// ---------------------------------------------------------
export type PrismNode = z.infer<typeof NodeSchema>;
export type PrismSlide = z.infer<typeof SlideSchema>;
export type PrismProject = z.infer<typeof ProjectSchema>;