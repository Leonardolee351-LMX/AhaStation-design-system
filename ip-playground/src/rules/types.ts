/** Shared types for the Puzzle Agent rule system. */

export type RoleId = 'collaborate' | 'demand' | 'create' | 'tool'

/**
 * Official function-role stills on the main hero board.
 * Ensemble / system boards keep the four `RoleId` collaboration tints.
 */
export type OfficialRoleId =
  | 'coding'
  | 'support'
  | 'workflow'
  | 'writing'
  | 'planning'
  | 'design'
  | 'analytics'
  | 'research'
  | 'teach'

/**
 * Mechanical edge kind, used by bite / array layout.
 * Prefer `EdgeForm` (`concave` | `convex` | `flat`) at the IP-definition layer;
 * the two are aliases: concave = input, convex = output.
 */
export type EdgeKind = 'flat' | 'input' | 'output'

/** IP-definition variable: the form of one edge of the puzzle body. */
export type EdgeForm = 'concave' | 'convex' | 'flat'

export type EdgeSide = 'top' | 'right' | 'bottom' | 'left'

export type EdgeMap = Record<EdgeSide, EdgeKind>

export type EdgeFormMap = Record<EdgeSide, EdgeForm>

/** -1 diverge · 0 parallel · 1 converge, or the named relation. */
export type GazeRelation = 'parallel' | 'converge' | 'diverge'

/**
 * Legacy inner-eye opening (ensemble / system only). Main hero no longer
 * uses eyelid cutouts; see FaceStyle.
 */
export type EyeShape = 'round' | 'squint' | 'sleep' | 'sad' | 'soft' | 'worry'

/**
 * Official 表情/状态 graphic face for the main hero.
 * Order matches user-emotion-states-v2.png, plus 待审阅.
 * `look` is the shared looking face used by 默认 and all role chips (no bulb).
 */
export type FaceStyle =
  | 'look'
  | 'focus'
  | 'happy'
  | 'inspire'
  | 'rest'
  | 'think'
  | 'discover'
  | 'done'
  | 'like'
  | 'review'

export type EyeParams = {
  /** -1 (left) … 1 (right) */
  pupilX: number
  /** -1 (up) … 1 (down) */
  pupilY: number
  /** 0 closed … 1 fully open. Covers the eye; never resizes the eyeball. */
  openness: number
  gaze: GazeRelation
  /** Optional; defaults to `round` so older callers stay valid. */
  eyeShape?: EyeShape
  /** Official graphic face. Defaults to `look`. */
  faceStyle?: FaceStyle
}

export type EmotionId =
  | 'look'
  | 'focus'
  | 'happy'
  | 'inspire'
  | 'rest'
  | 'think'
  | 'discover'
  | 'done'
  | 'like'
  | 'review'
  | 'doubt'
  | 'moved'
  | 'sad'

/** Top-level main-board states: official default + nine function roles. */
export type AgentStateId = 'default' | OfficialRoleId

/** Vertex-color recipe for the filleted hero body. */
export type HeroBodyPaint =
  | 'official'
  | 'mintTail'
  | 'design'
  | 'teach'
  | 'roleCollab'
  | 'roleDemand'
  | 'roleCreate'
  | 'roleTool'
  | 'roleFrost'

export type ColorToken = {
  id: RoleId
  label: string
  /** Highlight / lit side */
  from: string
  mid: string
  /** Shade / unlit side */
  to: string
  shadow: string
  glow: string
  thickness: string
  eyeLid: string
}

export type LightParams = {
  /**
   * Direction the light comes FROM, in degrees.
   * 0 = top, 90 = right, 180 = bottom, 270 = left. Default 315 (top-left).
   */
  angle: number
  /** 0 flat … 1 full contrast */
  intensity: number
}

export type AgentVisual = {
  eyes: EyeParams
  light: LightParams
  /** 0–1, used by idle breath. */
  breath: number
}

export type SystemStateId =
  | 'wait'
  | 'success'
  | 'fail'
  | 'plug'
  | 'unplug'
  | 'input'
  | 'process'
  | 'output'
  | 'embed'
  | 'arrival'
  | 'review'

export type EnsembleMode = 'bite' | 'array' | 'stack'
