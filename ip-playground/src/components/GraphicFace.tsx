import { GAZE_BLEND, faceStyleOf } from '../rules/index.ts'
import type { EyeParams, FaceStyle } from '../rules/index.ts'

const INK = '#1A1F2E'
const BLUSH = 'rgba(255, 120, 145, 0.55)'
const FRAME = '#1C2233'

/**
 * Official 表情/状态 graphic face for the main hero.
 * No eyelids, no brows. Every style keeps visible eye whites.
 * 休息 uses downward-bracket (∪) pupils; 完成 uses upward-bracket (∩) pupils.
 * Optional dark round glasses (规划) sit on the same face plane.
 */
export function GraphicFace({
  uid,
  cx,
  cy,
  eyes,
  blink,
  scale = 0.84,
  glasses = false,
}: {
  uid: string
  cx: number
  cy: number
  eyes: EyeParams
  blink: number
  scale?: number
  glasses?: boolean
}) {
  const style = faceStyleOf(eyes)
  const eyeR = 19.2 * scale
  const pupilR = pupilRadius(style, 9.4 * scale)
  const gap = 32.5 * (scale / 0.84)
  const travel = eyeR - pupilR - 1.6 * scale
  const blend = GAZE_BLEND[eyes.gaze]
  const converge = blend * 0.22
  const lx = (eyes.pupilX + converge) * travel
  const rx = (eyes.pupilX - converge) * travel
  const py = eyes.pupilY * travel
  const left = { x: cx - gap / 2, y: cy }
  const right = { x: cx + gap / 2, y: cy }
  const holdGlyphs = style === 'rest' || style === 'done'
  const open = Math.min(1, Math.max(0, eyes.openness * (holdGlyphs ? 1 : blink)))
  const blinking = !holdGlyphs && open < 0.45

  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-gf-eye`} cx="32%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="58%" stopColor="#F7FBFF" />
          <stop offset="100%" stopColor="#D5E4F6" />
        </radialGradient>
        <radialGradient id={`${uid}-gf-pupil`} cx="36%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#2C3348" />
          <stop offset="55%" stopColor="#14161E" />
          <stop offset="100%" stopColor="#07080C" />
        </radialGradient>
        <radialGradient id={`${uid}-gf-heart`} cx="34%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FF8AA3" />
          <stop offset="55%" stopColor="#FF5B7C" />
          <stop offset="100%" stopColor="#E83A62" />
        </radialGradient>
      </defs>

      {blinking ? (
        <>
          <BlinkLine x={left.x} y={left.y} r={eyeR} />
          <BlinkLine x={right.x} y={right.y} r={eyeR} />
        </>
      ) : (
        <FaceMarks
          uid={uid}
          style={style}
          left={left}
          right={right}
          eyeR={eyeR}
          pupilR={pupilR}
          lx={lx}
          rx={rx}
          py={py}
          cy={cy}
        />
      )}

      {glasses ? <Glasses left={left} right={right} eyeR={eyeR} cy={cy} /> : null}
    </g>
  )
}

function pupilRadius(style: FaceStyle, base: number): number {
  if (style === 'done') return base * 0.78
  if (style === 'inspire') return base * 1.08
  if (style === 'rest') return base * 0.92
  if (style === 'happy') return base * 0.88
  return base
}

function FaceMarks({
  uid,
  style,
  left,
  right,
  eyeR,
  pupilR,
  lx,
  rx,
  py,
  cy,
}: {
  uid: string
  style: FaceStyle
  left: { x: number; y: number }
  right: { x: number; y: number }
  eyeR: number
  pupilR: number
  lx: number
  rx: number
  py: number
  cy: number
}) {
  const kind: PupilKind =
    style === 'happy'
      ? 'arc'
      : style === 'rest'
        ? 'cup'
        : style === 'inspire'
          ? 'energetic'
          : style === 'done'
            ? 'cap'
            : style === 'like'
              ? 'heart'
              : 'round'

  return (
    <>
      <WhiteEye
        uid={uid}
        x={left.x}
        y={left.y}
        eyeR={eyeR}
        pupilR={pupilR}
        px={lx}
        py={py}
        kind={kind}
      />
      <WhiteEye
        uid={uid}
        x={right.x}
        y={right.y}
        eyeR={eyeR}
        pupilR={pupilR}
        px={rx}
        py={py}
        kind={kind}
      />
      {style === 'like' ? (
        <>
          <ellipse
            cx={left.x - eyeR * 0.95}
            cy={cy + eyeR * 0.95}
            rx={eyeR * 0.48}
            ry={eyeR * 0.24}
            fill={BLUSH}
          />
          <ellipse
            cx={right.x + eyeR * 0.95}
            cy={cy + eyeR * 0.95}
            rx={eyeR * 0.48}
            ry={eyeR * 0.24}
            fill={BLUSH}
          />
        </>
      ) : null}
      {/* Mouths removed: every official graphic face is eyes-only. */}
    </>
  )
}

type PupilKind = 'round' | 'arc' | 'cup' | 'cap' | 'energetic' | 'tight' | 'heart'

function WhiteEye({
  uid,
  x,
  y,
  eyeR,
  pupilR,
  px,
  py,
  kind,
}: {
  uid: string
  x: number
  y: number
  eyeR: number
  pupilR: number
  px: number
  py: number
  kind: PupilKind
}) {
  return (
    <g>
      <ellipse
        cx={x + 0.3}
        cy={y + eyeR * 0.16}
        rx={eyeR * 0.96}
        ry={eyeR * 0.9}
        fill="rgba(40, 70, 130, 0.14)"
      />
      <circle cx={x} cy={y} r={eyeR} fill={`url(#${uid}-gf-eye)`} />
      <circle
        cx={x}
        cy={y}
        r={eyeR}
        fill="none"
        stroke="rgba(255,255,255,0.65)"
        strokeWidth={0.7}
      />
      <Pupil uid={uid} x={x} y={y} eyeR={eyeR} pupilR={pupilR} px={px} py={py} kind={kind} />
    </g>
  )
}

function Pupil({
  uid,
  x,
  y,
  eyeR,
  pupilR,
  px,
  py,
  kind,
}: {
  uid: string
  x: number
  y: number
  eyeR: number
  pupilR: number
  px: number
  py: number
  kind: PupilKind
}) {
  if (kind === 'heart') {
    return (
      <g transform={`translate(${x + px} ${y + py})`}>
        <path d={heartPath(0, 0, pupilR * 1.22)} fill={`url(#${uid}-gf-heart)`} />
        <circle cx={-pupilR * 0.22} cy={-pupilR * 0.28} r={pupilR * 0.22} fill="white" opacity={0.95} />
      </g>
    )
  }

  if (kind === 'arc') {
    const w = eyeR * 0.52
    const lift = eyeR * 0.22
    const y0 = y + eyeR * 0.08
    return (
      <g>
        <path
          d={`M ${x - w} ${y0} Q ${x} ${y0 + lift} ${x + w} ${y0}`}
          fill="none"
          stroke={INK}
          strokeWidth={eyeR * 0.28}
          strokeLinecap="round"
        />
        <circle cx={x - w * 0.15} cy={y0 - eyeR * 0.28} r={eyeR * 0.1} fill="white" opacity={0.9} />
      </g>
    )
  }

  if (kind === 'cup' || kind === 'cap') {
    // Soft bracket pupils sitting in the eye white: ∪ at the bottom (rest), ∩ at the top (done).
    const w = eyeR * 0.5
    const lift = eyeR * 0.42
    const y0 = kind === 'cup' ? y + eyeR * 0.18 : y - eyeR * 0.16
    const qy = kind === 'cup' ? y0 + lift : y0 - lift
    const hiY = kind === 'cup' ? y0 - eyeR * 0.22 : y0 + eyeR * 0.1
    return (
      <g>
        <path
          d={`M ${x - w} ${y0} Q ${x} ${qy} ${x + w} ${y0}`}
          fill="none"
          stroke={INK}
          strokeWidth={eyeR * 0.26}
          strokeLinecap="round"
        />
        <circle cx={x - w * 0.18} cy={hiY} r={eyeR * 0.09} fill="white" opacity={0.9} />
      </g>
    )
  }

  const glow = kind === 'energetic'
  const pr = kind === 'tight' ? pupilR : pupilR
  return (
    <>
      {glow ? (
        <circle cx={x + px} cy={y + py} r={pr * 1.22} fill="rgba(90, 150, 255, 0.16)" />
      ) : null}
      <circle cx={x + px} cy={y + py} r={pr} fill={`url(#${uid}-gf-pupil)`} />
      <circle
        cx={x + px - pr * 0.32}
        cy={y + py - pr * 0.38}
        r={pr * (glow ? 0.34 : 0.28)}
        fill="white"
        opacity={0.96}
      />
      <circle
        cx={x + px + pr * 0.28}
        cy={y + py + pr * 0.22}
        r={pr * 0.12}
        fill="white"
        opacity={0.7}
      />
    </>
  )
}

function BlinkLine({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <path
      d={`M ${x - r * 0.72} ${y + r * 0.08} Q ${x} ${y - r * 0.12} ${x + r * 0.72} ${y + r * 0.08}`}
      fill="none"
      stroke={INK}
      strokeWidth={r * 0.2}
      strokeLinecap="round"
    />
  )
}

function Glasses({
  left,
  right,
  eyeR,
  cy,
}: {
  left: { x: number; y: number }
  right: { x: number; y: number }
  eyeR: number
  cy: number
}) {
  const r = eyeR * 1.16
  const sw = eyeR * 0.16
  const bridgeY = cy - eyeR * 0.08
  return (
    <g>
      <ellipse
        cx={left.x}
        cy={left.y + eyeR * 0.08}
        rx={r * 0.98}
        ry={r * 0.9}
        fill="none"
        stroke="rgba(20, 30, 60, 0.18)"
        strokeWidth={sw * 1.15}
      />
      <circle
        cx={left.x}
        cy={left.y}
        r={r}
        fill="none"
        stroke={FRAME}
        strokeWidth={sw}
      />
      <circle
        cx={right.x}
        cy={right.y}
        r={r}
        fill="none"
        stroke={FRAME}
        strokeWidth={sw}
      />
      <path
        d={`M ${left.x + r - sw * 0.15} ${bridgeY} Q ${(left.x + right.x) / 2} ${bridgeY - eyeR * 0.18} ${right.x - r + sw * 0.15} ${bridgeY}`}
        fill="none"
        stroke={FRAME}
        strokeWidth={sw * 0.72}
        strokeLinecap="round"
      />
      {/* Upper rim highlight, so the frames read as slightly 3D. */}
      <path
        d={arcHighlight(left.x, left.y, r - sw * 0.35, -2.4, -0.7)}
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth={sw * 0.35}
        strokeLinecap="round"
      />
      <path
        d={arcHighlight(right.x, right.y, r - sw * 0.35, -2.4, -0.7)}
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth={sw * 0.35}
        strokeLinecap="round"
      />
    </g>
  )
}

function arcHighlight(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const p0 = `${cx + Math.cos(a0) * r} ${cy + Math.sin(a0) * r}`
  const p1 = `${cx + Math.cos(a1) * r} ${cy + Math.sin(a1) * r}`
  return `M ${p0} A ${r} ${r} 0 0 1 ${p1}`
}

function heartPath(x: number, y: number, s: number): string {
  const k = s / 16
  return [
    `M ${x} ${y + 6 * k}`,
    `C ${x} ${y + 2 * k}, ${x - 6 * k} ${y - 2 * k}, ${x - 10 * k} ${y - 2 * k}`,
    `C ${x - 16 * k} ${y - 2 * k}, ${x - 16 * k} ${y + 6 * k}, ${x - 16 * k} ${y + 6 * k}`,
    `C ${x - 16 * k} ${y + 11 * k}, ${x - 8 * k} ${y + 16.5 * k}, ${x} ${y + 21 * k}`,
    `C ${x + 8 * k} ${y + 16.5 * k}, ${x + 16 * k} ${y + 11 * k}, ${x + 16 * k} ${y + 6 * k}`,
    `C ${x + 16 * k} ${y + 6 * k}, ${x + 16 * k} ${y - 2 * k}, ${x + 10 * k} ${y - 2 * k}`,
    `C ${x + 6 * k} ${y - 2 * k}, ${x} ${y + 2 * k}, ${x} ${y + 6 * k}`,
    'Z',
  ].join(' ')
}
