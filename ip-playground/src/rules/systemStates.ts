import { EMOTION_EYES } from './expressions.ts'
import type { EmotionId, EyeParams, SystemStateId } from './types.ts'

export const SYSTEM_STATE_GROUPS: { id: 'status' | 'scene'; label: string }[] = [
  { id: 'status', label: '运行状态' },
  { id: 'scene', label: '形象动作 / 使用场景' },
]

export const SYSTEM_STATES: {
  id: SystemStateId
  group: 'status' | 'scene'
  label: string
  hint: string
  emotion: EmotionId
}[] = [
  { id: 'wait', group: 'status', label: '等待', hint: '轻轻呼吸，三点省略在身旁等待', emotion: 'look' },
  { id: 'success', group: 'status', label: '成功', hint: '完成表情 + 短确认点头/回弹', emotion: 'done' },
  { id: 'fail', group: 'status', label: '失败', hint: '短促下沉与轻摇，眼白仍在', emotion: 'look' },
  { id: 'review', group: 'status', label: '待审阅', hint: '稍稍停住，注视身旁的审阅文稿', emotion: 'review' },
  { id: 'arrival', group: 'status', label: '新消息到来', hint: '通知气泡抵达，注视并轻转身', emotion: 'look' },
  { id: 'plug', group: 'status', label: '接入屏幕', hint: '角色靠近屏幕并坐入显示区', emotion: 'look' },
  { id: 'unplug', group: 'status', label: '拔出屏幕', hint: '从屏幕中退出，再落回原位', emotion: 'look' },
  { id: 'input', group: 'scene', label: '输入 / 接收', hint: '卡片靠近左侧，角色注视卡片', emotion: 'look' },
  { id: 'process', group: 'scene', label: '处理 / 组合', hint: '半透明图层在右侧组装堆叠', emotion: 'look' },
  { id: 'output', group: 'scene', label: '输出 / 生成', hint: '盒子爆开，角色弹出后俯视开盒', emotion: 'look' },
  { id: 'embed', group: 'scene', label: '嵌入 / 集成', hint: '角色出现在笔记本屏幕里', emotion: 'focus' },
]

export const SYSTEM_STATE_EYES: Record<SystemStateId, EyeParams> = {
  wait: { ...EMOTION_EYES.look, pupilX: 0, pupilY: 0.02, openness: 0.96, gaze: 'parallel' },
  success: { ...EMOTION_EYES.done, pupilY: -0.18 },
  fail: { pupilX: 0, pupilY: 0.42, openness: 1, gaze: 'converge', eyeShape: 'round', faceStyle: 'look' },
  review: { ...EMOTION_EYES.review },
  arrival: { pupilX: 0.42, pupilY: -0.28, openness: 1, gaze: 'converge', eyeShape: 'round', faceStyle: 'look' },
  plug: { ...EMOTION_EYES.focus, pupilX: 0.08, pupilY: 0.14 },
  unplug: { ...EMOTION_EYES.look, pupilX: 0, pupilY: 0 },
  input: { pupilX: -0.58, pupilY: 0.08, openness: 1, gaze: 'converge', eyeShape: 'round', faceStyle: 'look' },
  process: { pupilX: 0.48, pupilY: -0.06, openness: 1, gaze: 'parallel', eyeShape: 'round', faceStyle: 'look' },
  output: { ...EMOTION_EYES.look, pupilX: 0, pupilY: 0.34, gaze: 'converge' },
  embed: { ...EMOTION_EYES.focus, pupilX: 0, pupilY: 0.12 },
}

export function systemStateById(id: SystemStateId) {
  const found = SYSTEM_STATES.find((s) => s.id === id)
  if (!found) throw new Error(`unknown system state: ${id}`)
  return found
}
