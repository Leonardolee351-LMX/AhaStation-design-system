import { DEFAULT_EYES, EMOTION_EYES } from './expressions.ts'
import { DEFAULT_EDGES, array2x2, bitePair } from './interfaces.ts'
import type { EdgeMap, EmotionId, EnsembleMode, EyeParams, RoleId } from './types.ts'

/** Official 子 Agent combo presentations (图片 1 「形态延展 / 协作场景」). */

export const BITE_DEFAULT_ROLES: [RoleId, RoleId] = ['collaborate', 'create']

export const ARRAY_DEFAULT_ROLES: [RoleId, RoleId, RoleId, RoleId] = [
  'collaborate',
  'demand',
  'create',
  'tool',
]

export type StackPieceRule = {
  key: string
  edges: EdgeMap
  face: 'front' | 'back'
  eyes?: EyeParams
  x: number
  y: number
  z: number
  rotation?: number
  rotationY?: number
  rotationX?: number
  size: number
}

/**
 * 协作场景 pile, tuned toward pic1-roles_combos:
 * purple left, official blue on top, yellow right, mint bottom, frost backs.
 */
export const STACK_PIECES: StackPieceRule[] = [
  { key: 's0', edges: DEFAULT_EDGES, face: 'back', x: -8, y: 70, rotation: -10, z: 0, size: 164 },
  {
    key: 's1',
    edges: DEFAULT_EDGES,
    face: 'front',
    eyes: { ...EMOTION_EYES.look, pupilX: -0.12, pupilY: 0.04 },
    x: -64,
    y: 16,
    rotation: -20,
    rotationY: 12,
    z: 2,
    size: 176,
  },
  {
    key: 's2',
    edges: DEFAULT_EDGES,
    face: 'front',
    eyes: { ...EMOTION_EYES.look, pupilX: 0.18, pupilY: -0.02 },
    x: 70,
    y: 10,
    rotation: 22,
    rotationY: -10,
    z: 3,
    size: 172,
  },
  { key: 's3', edges: DEFAULT_EDGES, face: 'back', x: 36, y: 58, rotation: 18, z: 1, size: 150 },
  {
    key: 's4',
    edges: DEFAULT_EDGES,
    face: 'front',
    eyes: { ...EMOTION_EYES.look, pupilY: -0.06 },
    x: 2,
    y: -40,
    rotation: 6,
    rotationY: -4,
    z: 5,
    size: 188,
  },
  {
    key: 's5',
    edges: DEFAULT_EDGES,
    face: 'front',
    eyes: { ...EMOTION_EYES.look, pupilY: 0.04 },
    x: -4,
    y: 52,
    rotation: -8,
    rotationY: 6,
    z: 4,
    size: 168,
  },
]

/** Index-aligned with STACK_PIECES. Back slots still have a role for the swatch, but paint frost. */
export const STACK_DEFAULT_ROLES: RoleId[] = [
  'demand',
  'demand',
  'create',
  'collaborate',
  'collaborate',
  'tool',
]

export function biteEyes(side: 'left' | 'right'): EyeParams {
  if (side === 'left') {
    return { ...EMOTION_EYES.look, pupilX: 0.44, pupilY: 0.04, gaze: 'converge' }
  }
  return { ...EMOTION_EYES.look, pupilX: -0.44, pupilY: 0.04, gaze: 'converge' }
}

export function arrayEyes(i: number): EyeParams {
  const looks: EyeParams[] = [
    { ...DEFAULT_EYES, pupilX: 0.22, pupilY: 0.04 },
    { ...DEFAULT_EYES, pupilX: -0.22, pupilY: 0.04 },
    { ...DEFAULT_EYES, pupilX: 0.18, pupilY: -0.06 },
    { ...DEFAULT_EYES, pupilX: -0.16, pupilY: -0.04 },
  ]
  return looks[i] ?? DEFAULT_EYES
}

export const BITE_PAIR = bitePair('horizontal')
export const ARRAY_CELLS = array2x2()

export type EnsemblePiece = {
  key: string
  role: RoleId
  edges: EdgeMap
  eyes: EyeParams
  face: 'front' | 'back'
  emotion?: EmotionId
  x: number
  y: number
  z: number
  rotation?: number
  rotationY?: number
  rotationX?: number
  size: number
}

export function officialEnsembleMeta(): Record<
  EnsembleMode,
  { label: string; hint: string }
> {
  return {
    bite: { label: '协作 Agent', hint: '双人咬合 · 多人协同、任务分配' },
    array: { label: '阵列', hint: '2×2 咬合，外圈接口保持开放' },
    stack: { label: '协作场景', hint: '多色有机堆叠，可出现背面' },
  }
}
