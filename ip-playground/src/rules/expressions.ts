import type { EmotionId, EyeParams, EyeShape, FaceStyle, GazeRelation } from './types.ts'

/**
 * Main-hero emotion is the official 表情/状态 graphic face (FaceStyle).
 * Every visible face keeps eye whites, including 休息 (downward-bracket
 * pupils in the whites + nightcap + Zzz) and 完成 (upward-bracket pupils).
 * Eyelid cutouts and brows stay off.
 */

export const GAZE_BLEND: Record<GazeRelation, number> = {
  diverge: -1,
  parallel: 0,
  converge: 1,
}

export function gazeFromBlend(blend: number): GazeRelation {
  if (blend > 0.33) return 'converge'
  if (blend < -0.33) return 'diverge'
  return 'parallel'
}

export const EMOTION_EYES: Record<EmotionId, EyeParams> = {
  // 注视 — official looking face for 默认 and all role chips (no bulb)
  look: { pupilX: 0.06, pupilY: -0.04, openness: 1, gaze: 'converge', eyeShape: 'round', faceStyle: 'look' },
  // 专注 — slight inward / forward focus
  focus: { pupilX: 0, pupilY: 0.04, openness: 1, gaze: 'converge', eyeShape: 'round', faceStyle: 'focus' },
  // 开心 — slight up (arc pupils, smile)
  happy: { pupilX: 0, pupilY: -0.12, openness: 1, gaze: 'parallel', eyeShape: 'round', faceStyle: 'happy' },
  // 灵感! — up and a bit wide
  inspire: { pupilX: 0, pupilY: -0.2, openness: 1, gaze: 'diverge', eyeShape: 'round', faceStyle: 'inspire' },
  // 休息 — whites + downward-bracket (∪) pupils, slightly down, plus nightcap + Zzz
  rest: { pupilX: 0, pupilY: 0.16, openness: 1, gaze: 'parallel', eyeShape: 'round', faceStyle: 'rest' },
  // 思考 — up and to the right, toward the “?”
  think: { pupilX: 0.36, pupilY: -0.34, openness: 1, gaze: 'parallel', eyeShape: 'round', faceStyle: 'think' },
  // 发现! — toward the upper-right bulb
  discover: { pupilX: 0.32, pupilY: -0.36, openness: 1, gaze: 'converge', eyeShape: 'round', faceStyle: 'discover' },
  // 完成! — gentle up, upward-bracket pupils
  done: { pupilX: 0, pupilY: -0.16, openness: 1, gaze: 'parallel', eyeShape: 'round', faceStyle: 'done' },
  // 喜欢 — slight down toward the heart / center
  like: { pupilX: 0, pupilY: 0.16, openness: 1, gaze: 'converge', eyeShape: 'round', faceStyle: 'like' },
  // 待审阅 — expectant, looking slightly up and aside toward the review card
  review: { pupilX: 0.18, pupilY: -0.16, openness: 1, gaze: 'converge', eyeShape: 'round', faceStyle: 'review' },
  // Hidden extras — kept so older boards typecheck; not shown on the main row.
  doubt: { pupilX: 0.16, pupilY: 0.22, openness: 1, gaze: 'converge', eyeShape: 'round', faceStyle: 'focus' },
  moved: { pupilX: 0, pupilY: 0.12, openness: 1, gaze: 'parallel', eyeShape: 'round', faceStyle: 'like' },
  sad: { pupilX: 0, pupilY: 0.28, openness: 1, gaze: 'converge', eyeShape: 'round', faceStyle: 'rest' },
}

export const EMOTION_META: Record<
  EmotionId,
  { label: string; source: 'board' | 'hidden'; hint: string }
> = {
  look: { label: '注视', source: 'hidden', hint: '圆眼白 + 瞳孔' },
  focus: { label: '专注', source: 'board', hint: '圆眼白 + 小开口' },
  happy: { label: '开心', source: 'board', hint: '眼白 + 弯瞳 + 微笑' },
  inspire: { label: '灵感!', source: 'board', hint: '眼白 + 冒泡泡（思考中）' },
  rest: { label: '休息', source: 'board', hint: '眼白 + 下括号瞳 + 睡帽 + Zzz' },
  think: { label: '思考', source: 'board', hint: '眼白 + 思考瞳 + ?' },
  discover: { label: '发现!', source: 'board', hint: '圆眼注视 + 灯泡表情' },
  done: { label: '完成!', source: 'board', hint: '眼白 + 上括号瞳 + 勾 + 烟花' },
  like: { label: '喜欢', source: 'board', hint: '眼白 + 心形瞳 + 腮红' },
  review: { label: '待审阅', source: 'board', hint: '眼白 + 期待瞳 + 文稿卡' },
  doubt: { label: '疑惑', source: 'hidden', hint: '' },
  moved: { label: '感动', source: 'hidden', hint: '' },
  sad: { label: '伤心', source: 'hidden', hint: '' },
}

/** Official eight, left-to-right, top then bottom, as on the board. */
export const PRIMARY_EMOTIONS: EmotionId[] = [
  'focus',
  'happy',
  'inspire',
  'rest',
  'think',
  'discover',
  'done',
  'like',
  'review',
]

export const EXTRA_EMOTIONS: EmotionId[] = []

/** Official default face: looking whites + pupils, no bulb. */
export const DEFAULT_EYES: EyeParams = { ...EMOTION_EYES.look }

export function eyeShapeOf(eyes: EyeParams): EyeShape {
  return eyes.eyeShape ?? 'round'
}

export function faceStyleOf(eyes: EyeParams): FaceStyle {
  return eyes.faceStyle ?? 'look'
}

export function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n))
}

export function clampUnit(n: number): number {
  return Math.min(1, Math.max(-1, n))
}

export function clampEyes(eyes: EyeParams): EyeParams {
  return {
    pupilX: clampUnit(eyes.pupilX),
    pupilY: clampUnit(eyes.pupilY),
    openness: clamp01(eyes.openness),
    gaze: eyes.gaze,
    eyeShape: eyes.eyeShape ?? 'round',
    faceStyle: eyes.faceStyle ?? 'look',
  }
}
