export type {
  AgentVisual,
  ColorToken,
  EdgeForm,
  EdgeFormMap,
  EdgeKind,
  EdgeMap,
  EdgeSide,
  EmotionId,
  EnsembleMode,
  EyeParams,
  EyeShape,
  FaceStyle,
  AgentStateId,
  OfficialRoleId,
  HeroBodyPaint,
  GazeRelation,
  LightParams,
  RoleId,
  SystemStateId,
} from './types.ts'

export {
  ROLE_COLORS,
  ROLE_ORDER,
  roleColor,
  OFFICIAL_ROLE_META,
  OFFICIAL_ROLE_ORDER,
  HERO_BODY_PAINT,
  heroBodyPaint,
  ensembleBodyPaint,
} from './colors.ts'

export {
  DEFAULT_EYES,
  EMOTION_EYES,
  eyeShapeOf,
  faceStyleOf,
  EMOTION_META,
  EXTRA_EMOTIONS,
  GAZE_BLEND,
  PRIMARY_EMOTIONS,
  clamp01,
  clampEyes,
  clampUnit,
  gazeFromBlend,
} from './expressions.ts'

export {
  DEFAULT_EDGES,
  DEFAULT_FORMS,
  EDGE_FORMS,
  EDGE_FORM_LABEL,
  EDGE_FORM_TO_KIND,
  EDGE_KIND_TO_FORM,
  EDGE_SIDE_LABEL,
  EDGE_SIDES,
  ENSEMBLE_META,
  FLAT_EDGES,
  OPPOSITE_SIDE,
  SHEET_FORM_PRESETS,
  array2x2,
  bitePair,
  edgesFromForms,
  edgesWith,
  formToKind,
  formsFromEdges,
  invertKind,
  kindToForm,
} from './interfaces.ts'

export {
  GEOMETRY,
  HERO_EXTRUDE,
  HERO_FILLET,
  HERO_GEOMETRY,
  HERO_POSE,
  sealConcaveEdges,
  gradientPoints,
  heroGradientPoints,
  lightVector,
  paintId,
  pieceCssStep,
  puzzleLayout,
  puzzleLayoutFromAmounts,
  sampleHeroContour,
  heroContourCount,
  HERO_CONTOUR,
  formToAmount,
  kindToAmount,
  amountsFromForms,
  amountsFromEdges,
  amountToKind,
} from './geometry.ts'

export type {
  GeometryProfile,
  InterfaceHub,
  PuzzleLayout,
  EdgeAmountMap,
} from './geometry.ts'

export {
  AGENT_STATES,
  DEFAULT_AGENT_STATE,
  agentStateById,
} from './states.ts'
export type { AgentStatePreset } from './states.ts'

export {
  SYSTEM_STATES,
  SYSTEM_STATE_GROUPS,
  SYSTEM_STATE_EYES,
  systemStateById,
} from './systemStates.ts'

export {
  REST_BODY_POSE,
  applyBodyPose,
  playExpressionBodyMotion,
} from './bodyMotion.ts'
export type { BodyPose, MotionTarget } from './bodyMotion.ts'


export {
  EXPRESSION_CUES,
  SYSTEM_CUES,
  expressionCue,
  systemCue,
} from './cues.ts'
export type { ExpressionCue, SystemCue } from './cues.ts'
