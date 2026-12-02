/**
 * One performance table: a state enter fires face, eye offset, body
 * motion, and the matching official SFX together.
 */
import { EMOTION_EYES } from './expressions.ts'
import { SYSTEM_STATE_EYES, SYSTEM_STATES } from './systemStates.ts'
import type { CueSfx } from '../audio/sfx.ts'
import type { EmotionId, EyeParams, SystemStateId } from './types.ts'

export type ExpressionCue = {
  eyes: EyeParams
  /** Body motion is keyed by the emotion id in playExpressionBodyMotion. */
  sfx?: CueSfx
}

export type SystemCue = {
  emotion: EmotionId
  eyes: EyeParams
  sfx?: CueSfx
}

/**
 * Expressions on the main board.
 * 完成 / 喜欢 → celebrate; 发现 → message (aha / received insight);
 * 灵感 → short bright tick (click.wav as the state cue, so the UI click
 * is suppressed). 开心 does not play celebrate — it would stack too
 * closely with 完成/喜欢. 专注 / 休息 / 思考 / 待审阅 stay silent
 * (chip click only).
 */
export const EXPRESSION_CUES: Record<EmotionId, ExpressionCue> = {
  look: { eyes: EMOTION_EYES.look },
  focus: { eyes: EMOTION_EYES.focus },
  happy: { eyes: EMOTION_EYES.happy },
  inspire: { eyes: EMOTION_EYES.inspire, sfx: { id: 'click' } },
  rest: { eyes: EMOTION_EYES.rest },
  think: { eyes: EMOTION_EYES.think },
  discover: { eyes: EMOTION_EYES.discover, sfx: { id: 'message' } },
  done: { eyes: EMOTION_EYES.done, sfx: { id: 'celebrate' } },
  like: { eyes: EMOTION_EYES.like, sfx: { id: 'celebrate' } },
  review: { eyes: EMOTION_EYES.review },
  doubt: { eyes: EMOTION_EYES.doubt },
  moved: { eyes: EMOTION_EYES.moved },
  sad: { eyes: EMOTION_EYES.sad },
}

/**
 * System states. 等待 plays a one-shot wait.wav on enter / 重新播放
 * (loop: false) and stays silent while the pose holds. Visual ellipsis
 * may still breathe; that is not an SFX loop. 新消息到来 plays
 * arrival.wav at bubble contact (~0.14s into a ~0.4s arrive tween).
 * 待审阅 is silent (chip click only). 接入 / 嵌入 play dock.wav at
 * contact (~0.36s into the 0.7s power3.out dock). 拔出 plays undock
 * at pull-out start (0ms). 输出 plays celebrate at the lid-pop
 * (~0.16s, after a brief squash anticipation). 处理 is silent so it does not fight 等待.
 *
 * prefers-reduced-motion: one-shot SFX still play unless muted.
 */
export const SYSTEM_CUES: Record<SystemStateId, SystemCue> = Object.fromEntries(
  SYSTEM_STATES.map((s) => [
    s.id,
    {
      emotion: s.emotion,
      eyes: SYSTEM_STATE_EYES[s.id],
      sfx: systemSfx(s.id),
    } satisfies SystemCue,
  ]),
) as Record<SystemStateId, SystemCue>

function systemSfx(id: SystemStateId): CueSfx | undefined {
  switch (id) {
    case 'wait':
      return { id: 'wait' }
    case 'arrival':
      return { id: 'arrival', delay: 0.14 }
    case 'review':
      return undefined
    case 'success':
      return { id: 'success' }
    case 'fail':
      return { id: 'fail' }
    case 'plug':
    case 'embed':
      return { id: 'dock', delay: 0.36 }
    case 'unplug':
      return { id: 'undock' }
    case 'input':
      return { id: 'message', delay: 0.08 }
    case 'process':
      return undefined
    case 'output':
      return { id: 'celebrate', delay: 0.16 }
    default:
      return undefined
  }
}

export function expressionCue(id: EmotionId): ExpressionCue {
  return EXPRESSION_CUES[id]
}

export function systemCue(id: SystemStateId): SystemCue {
  return SYSTEM_CUES[id]
}
