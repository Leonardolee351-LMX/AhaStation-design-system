import type {
  ColorToken,
  HeroBodyPaint,
  OfficialRoleId,
  AgentStateId,
  RoleId,
} from './types.ts'

/**
 * 配色即身份. Sampled toward the official closeup and the 形态延展 board:
 * high-key, candy-fresh chroma — not dusty gray-pastel.
 * These four tokens stay for EnsembleBoard / SystemStateBoard only.
 */
export const ROLE_COLORS: Record<RoleId, ColorToken> = {
  collaborate: {
    id: 'collaborate',
    label: '协作',
    from: '#E4F4FF',
    mid: '#5FB0FF',
    to: '#3D7BFF',
    shadow: 'rgba(70, 130, 230, 0.18)',
    glow: 'rgba(160, 220, 255, 0.65)',
    thickness: '#3A7AE8',
    eyeLid: '#8EC8FF',
  },
  demand: {
    id: 'demand',
    label: '需求',
    from: '#E8EEFF',
    mid: '#8BA0F5',
    to: '#6B7EE8',
    shadow: 'rgba(90, 110, 220, 0.16)',
    glow: 'rgba(180, 200, 255, 0.6)',
    thickness: '#5E72DC',
    eyeLid: '#B4C0F5',
  },
  create: {
    id: 'create',
    label: '创作',
    from: '#FFF3B0',
    mid: '#FFD44A',
    to: '#FFB82A',
    shadow: 'rgba(220, 160, 30, 0.16)',
    glow: 'rgba(255, 230, 120, 0.65)',
    thickness: '#E8A020',
    eyeLid: '#FFE27A',
  },
  tool: {
    id: 'tool',
    label: '工具',
    from: '#D4FFEF',
    mid: '#5EF0C4',
    to: '#2ED9A8',
    shadow: 'rgba(20, 160, 130, 0.16)',
    glow: 'rgba(140, 245, 210, 0.6)',
    thickness: '#22C49A',
    eyeLid: '#8EEAD0',
  },
}

export const ROLE_ORDER: RoleId[] = ['collaborate', 'demand', 'create', 'tool']

export function roleColor(id: RoleId | undefined): ColorToken {
  return ROLE_COLORS[id ?? 'collaborate']
}

/** Chip / caption tint for the nine official function roles. */
export const OFFICIAL_ROLE_META: Record<
  OfficialRoleId,
  { label: string; hint: string; mid: string }
> = {
  coding: { label: '编程', hint: '代码窗口 · 键盘 · 方块', mid: '#5B9CF0' },
  support: { label: '沟通', hint: '耳机 · 对话框', mid: '#4AA8E8' },
  workflow: { label: '流程', hint: '齿轮 · 步骤流', mid: '#8B9BE8' },
  writing: { label: '写作', hint: '钢笔 · 文稿', mid: '#5B8EE0' },
  planning: { label: '规划', hint: '眼镜 · 任务清单', mid: '#6B8CFF' },
  design: { label: '设计', hint: '色板 · 画笔 · 调色盘', mid: '#F0C84A' },
  analytics: { label: '分析', hint: '折线图 · 柱状图', mid: '#7B8CFF' },
  research: { label: '调研', hint: '放大镜 · 资料卡', mid: '#5EC8E0' },
  teach: { label: '讲解', hint: '书本 · 教鞭 · 图形卡', mid: '#F2D15A' },
}

export const OFFICIAL_ROLE_ORDER: OfficialRoleId[] = [
  'coding',
  'support',
  'workflow',
  'writing',
  'planning',
  'design',
  'analytics',
  'research',
  'teach',
]

/** Body vertex-color recipe for each main-board state. */
export const HERO_BODY_PAINT: Record<AgentStateId, HeroBodyPaint> = {
  default: 'official',
  coding: 'official',
  support: 'official',
  workflow: 'official',
  writing: 'official',
  planning: 'official',
  design: 'design',
  analytics: 'mintTail',
  research: 'mintTail',
  teach: 'teach',
}

export function heroBodyPaint(id: AgentStateId | undefined): HeroBodyPaint {
  return HERO_BODY_PAINT[id ?? 'default']
}

/** Vertex-color recipe for a 子 Agent combo piece. Back faces use frost. */
export function ensembleBodyPaint(role: RoleId, face: 'front' | 'back' = 'front'): HeroBodyPaint {
  if (face === 'back') return 'roleFrost'
  if (role === 'demand') return 'roleDemand'
  if (role === 'create') return 'roleCreate'
  if (role === 'tool') return 'roleTool'
  return 'roleCollab'
}
