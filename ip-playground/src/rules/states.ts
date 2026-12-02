import type { AgentStateId, EdgeFormMap, EmotionId, OfficialRoleId } from './types.ts'
import { DEFAULT_FORMS } from './interfaces.ts'
import { HERO_POSE } from './geometry.ts'
import { OFFICIAL_ROLE_META, OFFICIAL_ROLE_ORDER } from './colors.ts'

export type AgentStatePreset = {
  id: AgentStateId
  label: string
  hint: string
  /** Official function role; `default` has no off-body role props. */
  officialRole: OfficialRoleId | 'default'
  /** Off-body 3D role accessory; off for the official default hero. */
  showProp: boolean
  /** Looking face for default + roles; emotion chips may override. */
  emotion: EmotionId
  forms: EdgeFormMap
  pose: { rotationX: number; rotationY: number; rotationZ: number }
}

/**
 * First-class main-board states: standalone official hero, then the nine
 * official function-role stills (编程 / 沟通 / 流程 / 写作 / 规划 / 设计 /
 * 分析 / 调研 / 讲解).
 */
export const AGENT_STATES: AgentStatePreset[] = [
  {
    id: 'default',
    label: '默认',
    hint: '官方主形象，无角色道具',
    officialRole: 'default',
    showProp: false,
    emotion: 'look',
    forms: { ...DEFAULT_FORMS },
    pose: { ...HERO_POSE },
  },
  ...OFFICIAL_ROLE_ORDER.map((id): AgentStatePreset => ({
    id,
    label: OFFICIAL_ROLE_META[id].label,
    hint: OFFICIAL_ROLE_META[id].hint,
    officialRole: id,
    showProp: true,
    emotion: 'look',
    forms: { ...DEFAULT_FORMS },
    pose: { ...HERO_POSE },
  })),
]

export const DEFAULT_AGENT_STATE = AGENT_STATES[0]

export function agentStateById(id: AgentStateId): AgentStatePreset {
  return AGENT_STATES.find((s) => s.id === id) ?? DEFAULT_AGENT_STATE
}
