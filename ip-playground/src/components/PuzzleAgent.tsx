import { useId, useMemo } from 'react'
import type { CSSProperties } from 'react'
import {
  DEFAULT_EDGES,
  DEFAULT_EYES,
  GAZE_BLEND,
  GEOMETRY,
  gradientPoints,
  heroGradientPoints,
  lightVector,
  puzzleLayout,
  eyeShapeOf,
  roleColor,
} from '../rules/index.ts'
import { GraphicFace } from './GraphicFace.tsx'
import type {
  EdgeMap,
  EdgeSide,
  EyeParams,
  EyeShape,
  GeometryProfile,
  LightParams,
  RoleId,
} from '../rules/index.ts'

export type PuzzleAgentProps = {
  id?: string
  size?: number
  role?: RoleId
  edges?: EdgeMap
  eyes?: EyeParams
  blink?: number
  light?: LightParams
  rotation?: number
  rotationX?: number
  rotationY?: number
  scale?: number
  face?: 'front' | 'back'
  className?: string
  style?: CSSProperties
  label?: string
  /** Draw the soft ground halo under the piece. Default true. */
  showGround?: boolean
  /** `hero` is the main-agent silhouette + clay lighting. Other boards stay `standard`. */
  profile?: GeometryProfile
  /** `eyes` renders only the volumetric eye pair (for the extruded hero cap). */
  parts?: 'all' | 'eyes'
  /** Dark round glasses on the graphic face (规划). */
  glasses?: boolean
}

export const DEFAULT_LIGHT: LightParams = { angle: 318, intensity: 0.9 }

function mixHex(a: string, b: string, t: number): string {
  const pa = parseHex(a)
  const pb = parseHex(b)
  const m = (i: number) => Math.round(pa[i] + (pb[i] - pa[i]) * t)
  return `#${[m(0), m(1), m(2)].map((n) => n.toString(16).padStart(2, '0')).join('')}`
}

function parseHex(h: string): [number, number, number] {
  const s = h.replace('#', '')
  const n = s.length === 3 ? s.split('').map((c) => c + c).join('') : s
  return [
    parseInt(n.slice(0, 2), 16),
    parseInt(n.slice(2, 4), 16),
    parseInt(n.slice(4, 6), 16),
  ]
}

/**
 * Pure view module: one skeleton, all states via props.
 * Safe to reuse later in Remotion — pass frame-driven props, no runtime GSAP
 * is required inside this component.
 */
export function PuzzleAgent({
  id,
  size = 280,
  role = 'collaborate',
  edges = DEFAULT_EDGES,
  eyes = DEFAULT_EYES,
  blink = 1,
  light = DEFAULT_LIGHT,
  rotation = 0,
  rotationX = 0,
  rotationY = 0,
  scale = 1,
  face = 'front',
  className,
  style,
  label = '拼图仔',
  showGround = true,
  profile = 'standard',
  parts = 'all',
  glasses = false,
}: PuzzleAgentProps) {
  const autoId = useId().replace(/:/g, '')
  const uid = id ?? `pa${autoId}`
  const isHero = profile === 'hero'
  const layout = useMemo(() => puzzleLayout(edges, GEOMETRY.side, profile), [edges, profile])
  const token = roleColor(role)
  const g = isHero ? heroGradientPoints(light) : gradientPoints(light)
  const lv = lightVector(light.angle)

  const { side, r, x, y, cx, cy, d, viewBox, hubs } = layout
  const gx1 = x + g.x1 * side
  const gy1 = y + g.y1 * side
  const gx2 = x + g.x2 * side
  const gy2 = y + g.y2 * side

  const lit = isHero ? mixHex(token.from, '#FFFFFF', 0.22) : token.from
  const mid = token.mid
  const shade = isHero ? mixHex(token.to, '#6A74C8', 0.38) : token.to

  // Head / body specular anchors (clipped later — never float outside).
  const head = hubs.top.kind === 'output' ? hubs.top : null
  const specHeadX = (head?.x ?? cx) + lv.x * r * 0.28
  const specHeadY = (head?.y ?? y) + lv.y * r * 0.35 - r * 0.15
  // Single milky specular on the upper-left of the main volume (not the crown).
  const specBodyX = cx + lv.x * side * 0.18
  const specBodyY = cy + lv.y * side * 0.16 - side * 0.06
  const specRot = (Math.atan2(lv.y, lv.x) * 180) / Math.PI

  const cssRotate =
    rotationX !== 0 || rotationY !== 0 || rotation !== 0 || scale !== 1
  const transform = cssRotate
    ? [
        `rotateX(${rotationX}deg)`,
        `rotateY(${rotationY}deg)`,
        `rotate(${rotation}deg)`,
        `scale(${scale})`,
      ].join(' ')
    : undefined

  if (parts === 'eyes') {
    const lid = isHero ? mid : token.eyeLid
    return (
      <div
        style={{
          width: size,
          height: size,
          pointerEvents: 'none',
          ...style,
        }}
      >
        <svg
          width={size}
          height={size}
          viewBox={viewBox}
          role="img"
          aria-label={label}
          overflow="visible"
          style={{ display: 'block' }}
        >
          <defs>
            <radialGradient id={`${uid}-eye`} cx="32%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#F8FBFF" />
              <stop offset="100%" stopColor="#D7E6F8" />
            </radialGradient>
            <radialGradient id={`${uid}-pupil`} cx="36%" cy="32%" r="70%">
              <stop offset="0%" stopColor="#2C3348" />
              <stop offset="55%" stopColor="#14161E" />
              <stop offset="100%" stopColor="#07080C" />
            </radialGradient>
          </defs>
          {isHero ? (
            <GraphicFace
              uid={uid}
              cx={cx}
              cy={cy + 6}
              eyes={eyes}
              blink={blink}
              scale={0.84}
              glasses={glasses}
            />
          ) : (
            <Eyes
              uid={uid}
              cx={cx}
              cy={cy - 5}
              eyes={eyes}
              blink={blink}
              lidFill={lid}
              scale={1}
            />
          )}
        </svg>
      </div>
    )
  }

  return (
    <div
      className={className}
      style={{
        width: size,
        height: size,
        perspective: 920,
        pointerEvents: 'none',
        ...style,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={viewBox}
        role="img"
        aria-label={label}
        overflow="visible"
        style={{
          display: 'block',
          transform,
          transformStyle: 'preserve-3d',
        }}
      >
        <defs>
          <linearGradient
            id={`${uid}-body`}
            gradientUnits="userSpaceOnUse"
            x1={gx1}
            y1={gy1}
            x2={gx2}
            y2={gy2}
          >
            <stop offset="0%" stopColor={lit} />
            <stop offset={isHero ? '24%' : '28%'} stopColor={mid} />
            <stop offset="100%" stopColor={shade} />
          </linearGradient>
          <linearGradient
            id={`${uid}-back`}
            gradientUnits="userSpaceOnUse"
            x1={gx2}
            y1={gy2}
            x2={gx1}
            y2={gy2}
          >
            <stop offset="0%" stopColor={token.mid} />
            <stop offset="100%" stopColor={token.to} />
          </linearGradient>
          {!isHero && (
            <radialGradient
              id={`${uid}-specHead`}
              gradientUnits="userSpaceOnUse"
              cx={specHeadX}
              cy={specHeadY}
              r={r * 0.95}
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.95} />
              <stop offset="35%" stopColor="#FFFFFF" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
            </radialGradient>
          )}
          <radialGradient
            id={`${uid}-specBody`}
            cx="50%"
            cy="50%"
            r="50%"
          >
            <stop
              offset="0%"
              stopColor="#FFFFFF"
              stopOpacity={(isHero ? 0.5 : 0.22) * light.intensity}
            />
            <stop
              offset={isHero ? '32%' : '40%'}
              stopColor="#FFFFFF"
              stopOpacity={(isHero ? 0.18 : 0.08) * light.intensity}
            />
            <stop
              offset={isHero ? '68%' : '80%'}
              stopColor="#F4FAFF"
              stopOpacity={(isHero ? 0.04 : 0) * light.intensity}
            />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
          </radialGradient>
          <radialGradient
            id={`${uid}-sss`}
            cx="50%"
            cy="42%"
            r="58%"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.12 * light.intensity} />
            <stop offset="55%" stopColor="#E8F3FF" stopOpacity={0.03 * light.intensity} />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
          </radialGradient>
          <radialGradient
            id={`${uid}-form`}
            cx="50%"
            cy="50%"
            r="50%"
          >
            <stop offset="0%" stopColor={shade} stopOpacity={0.42 * light.intensity} />
            <stop offset="55%" stopColor={shade} stopOpacity={0.16 * light.intensity} />
            <stop offset="100%" stopColor={shade} stopOpacity={0} />
          </radialGradient>
          <linearGradient
            id={`${uid}-rim`}
            gradientUnits="userSpaceOnUse"
            x1={isHero ? x - 4 : x + side * 0.55}
            y1={isHero ? y : y}
            x2={isHero ? x + side * 0.55 : x + side + 4}
            y2={isHero ? y + side * 0.7 : y + side * 0.6}
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={isHero ? 0.38 * light.intensity : 0} />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity={isHero ? 0.08 * light.intensity : 0.1 * light.intensity} />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity={isHero ? 0 : 0.32 * light.intensity} />
          </linearGradient>
          <radialGradient id={`${uid}-eye`} cx="32%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#F8FBFF" />
            <stop offset="100%" stopColor="#D7E6F8" />
          </radialGradient>
          <radialGradient id={`${uid}-pupil`} cx="36%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#2C3348" />
            <stop offset="55%" stopColor="#14161E" />
            <stop offset="100%" stopColor="#07080C" />
          </radialGradient>
          <filter id={`${uid}-ground`} x="-40%" y="-40%" width="180%" height="200%">
            <feGaussianBlur stdDeviation={isHero ? 4.2 : 3.2} />
          </filter>
          <clipPath id={`${uid}-bodyClip`}>
            <path d={d} />
          </clipPath>
        </defs>

        {showGround && (
          <g>
            <ellipse
              cx={cx}
              cy={y + side + (isHero ? 18 : 14)}
              rx={side * (isHero ? 0.7 : 0.62)}
              ry={isHero ? 16 : 13}
              fill={token.glow}
              opacity={isHero ? 0.32 : 0.45}
              filter={`url(#${uid}-ground)`}
            />
            <ellipse
              cx={cx}
              cy={y + side + (isHero ? 18 : 14)}
              rx={side * (isHero ? 0.42 : 0.38)}
              ry={isHero ? 6.5 : 5.5}
              fill="white"
              opacity={0.3}
              filter={`url(#${uid}-ground)`}
            />
            {!isHero && (
              <ellipse
                cx={cx - lv.x * 2}
                cy={y + side + 12}
                rx={side * 0.34}
                ry={7}
                fill={token.shadow}
                opacity={0.45}
                filter={`url(#${uid}-ground)`}
              />
            )}
          </g>
        )}

{/* Body fill — no extruded duplicate, no drop-shadow on the path */}
        <path d={d} fill={face === 'back' ? `url(#${uid}-back)` : `url(#${uid}-body)`} />

        {/* All lighting strictly clipped to the body, so nothing floats off it */}
        <g clipPath={`url(#${uid}-bodyClip)`}>
          {isHero && (
            <ellipse
              cx={cx + lv.x * side * 0.12}
              cy={cy + lv.y * side * 0.12}
              rx={side * 0.7}
              ry={side * 0.58}
              fill={`url(#${uid}-sss)`}
              transform={`rotate(${specRot} ${cx + lv.x * side * 0.12} ${cy + lv.y * side * 0.12})`}
            />
          )}
          <ellipse
            cx={specBodyX}
            cy={specBodyY}
            rx={isHero ? side * 0.42 : side * 0.48}
            ry={isHero ? side * 0.30 : side * 0.4}
            fill={`url(#${uid}-specBody)`}
            transform={`rotate(${specRot} ${specBodyX} ${specBodyY})`}
          />
          {!isHero && head && (
            <circle
              cx={head.x}
              cy={head.y}
              r={r * 1.15}
              fill={`url(#${uid}-specHead)`}
            />
          )}
          {/* Volume shade on the unlit side */}
          {isHero ? (
            <ellipse
              cx={cx - lv.x * side * 0.36}
              cy={cy - lv.y * side * 0.3 + side * 0.08}
              rx={side * 0.5}
              ry={side * 0.44}
              fill={`url(#${uid}-form)`}
            />
          ) : (
            <ellipse
              cx={cx - lv.x * side * 0.38}
              cy={cy - lv.y * side * 0.32 + side * 0.06}
              rx={side * 0.52}
              ry={side * 0.46}
              fill={token.to}
              opacity={0.16 + 0.14 * light.intensity}
            />
          )}
          <rect
            x={x - r}
            y={y - r}
            width={side + r * 2}
            height={side + r * 2}
            fill={`url(#${uid}-rim)`}
            style={{ mixBlendMode: 'screen' }}
          />
          <SlotAO
            uid={uid}
            layout={layout}
            intensity={light.intensity}
            gentle={isHero}
          />
          {!isHero && <NeckAO layout={layout} />}
        </g>

        {isHero && (
          <path
            d={d}
            fill="none"
            stroke="rgba(210, 230, 255, 0.55)"
            strokeWidth={1.15}
            opacity={0.35 * light.intensity}
          />
        )}

        {face === 'front' ? (
          isHero ? (
            <GraphicFace
              uid={uid}
              cx={cx}
              cy={cy + 6}
              eyes={eyes}
              blink={blink}
              scale={0.84}
              glasses={glasses}
            />
          ) : (
            <Eyes
              uid={uid}
              cx={cx}
              cy={cy - 5}
              eyes={eyes}
              blink={blink}
              lidFill={`url(#${uid}-body)`}
              scale={1}
            />
          )
        ) : (
          <BackMark cx={cx} cy={cy} color={token.from} />
        )}
      </svg>
    </div>
  )
}

function Eyes({
  uid,
  cx,
  cy,
  eyes,
  blink,
  lidFill,
  scale = 1,
}: {
  uid: string
  cx: number
  cy: number
  eyes: EyeParams
  blink: number
  lidFill: string
  scale?: number
}) {
  const eyeR = 19.2 * scale
  const pupilR = 9.4 * scale
  const gap = scale === 1 ? 33.2 : 37
  const travel = eyeR - pupilR - 1.8 * scale
  const openness = Math.min(1, Math.max(0, eyes.openness * blink))
  const blend = GAZE_BLEND[eyes.gaze]
  const converge = blend * 0.22
  const shape = eyeShapeOf(eyes)

  const left = { x: cx - gap / 2, y: cy }
  const right = { x: cx + gap / 2, y: cy }

  const lx = (eyes.pupilX + converge) * travel
  const rx = (eyes.pupilX - converge) * travel
  const py = eyes.pupilY * travel

  return (
    <g>
      <SingleEye
        id={`${uid}-l`}
        side="l"
        x={left.x}
        y={left.y}
        eyeR={eyeR}
        pupilR={pupilR}
        px={lx}
        py={py}
        openness={openness}
        lidFill={lidFill}
        uid={uid}
        shape={shape}
        softContact={scale !== 1}
      />
      <SingleEye
        id={`${uid}-r`}
        side="r"
        x={right.x}
        y={right.y}
        eyeR={eyeR}
        pupilR={pupilR}
        px={rx}
        py={py}
        openness={openness}
        lidFill={lidFill}
        uid={uid}
        shape={shape}
        softContact={scale !== 1}
      />
    </g>
  )
}

function lensPath(x: number, y: number, rx: number, ry: number): string {
  return `M ${x - rx} ${y} A ${rx} ${ry} 0 0 1 ${x + rx} ${y} A ${rx} ${ry} 0 0 1 ${x - rx} ${y} Z`
}

function circlePath(x: number, y: number, r: number): string {
  return `M ${x - r} ${y} A ${r} ${r} 0 1 1 ${x + r} ${y} A ${r} ${r} 0 1 1 ${x - r} ${y} Z`
}

function almondPath(
  x: number,
  _y: number,
  r: number,
  leftY: number,
  rightY: number,
  top: number,
  bot: number,
): string {
  const lx = x - r * 0.98
  const rx = x + r * 0.98
  return [
    `M ${lx} ${leftY}`,
    `C ${x - r * 0.38} ${top} ${x + r * 0.38} ${top} ${rx} ${rightY}`,
    `C ${x + r * 0.42} ${bot} ${x - r * 0.42} ${bot} ${lx} ${leftY}`,
    'Z',
  ].join(' ')
}

/** Inner white/iris/pupil opening. Eyeball size never changes. */
function innerOpeningPath(
  shape: EyeShape,
  x: number,
  y: number,
  r: number,
  openness: number,
  side: 'l' | 'r',
): string {
  if (shape === 'round') return circlePath(x, y, r)
  if (shape === 'squint') {
    const ry = r * (0.16 + 0.3 * openness)
    return lensPath(x, y, r, Math.max(ry, r * 0.14))
  }
  if (shape === 'sleep') {
    const ry = r * (0.035 + 0.1 * openness)
    return lensPath(x, y + r * 0.04, r * 0.96, Math.max(ry, r * 0.04))
  }
  if (shape === 'sad') {
    const outer = r * 0.26
    const inner = r * 0.08
    const leftY = y + (side === 'l' ? outer : inner)
    const rightY = y + (side === 'r' ? outer : inner)
    const top = y - r * (0.26 + 0.28 * openness)
    const bot = y + r * (0.4 + 0.16 * openness)
    return almondPath(x, y, r, leftY, rightY, top, bot)
  }
  if (shape === 'soft') {
    const drop = r * 0.06
    const top = y - r * (0.52 + 0.3 * openness)
    const bot = y + r * (0.48 + 0.18 * openness)
    return almondPath(x, y, r, y + drop, y + drop, top, bot)
  }
  // worry: heavy upper lid, slightly dropped outer corner
  const loft = y - r * (0.18 + 0.5 * openness)
  const lDrop = side === 'l' ? r * 0.07 : r * 0.02
  const rDrop = side === 'r' ? r * 0.07 : r * 0.02
  return [
    `M ${x - r} ${y + lDrop}`,
    `C ${x - r * 0.62} ${y + r * 0.96} ${x + r * 0.62} ${y + r * 0.96} ${x + r} ${y + rDrop}`,
    `C ${x + r * 0.55} ${loft + rDrop * 0.3} ${x - r * 0.55} ${loft + lDrop * 0.3} ${x - r} ${y + lDrop}`,
    'Z',
  ].join(' ')
}

function SingleEye({
  id,
  side,
  x,
  y,
  eyeR,
  pupilR,
  px,
  py,
  openness,
  lidFill,
  uid,
  shape,
  softContact = false,
}: {
  id: string
  side: 'l' | 'r'
  x: number
  y: number
  eyeR: number
  pupilR: number
  px: number
  py: number
  openness: number
  lidFill: string
  uid: string
  shape: EyeShape
  softContact?: boolean
}) {
  const lidTravel = eyeR * 2 + 3
  const upper = (1 - openness) * lidTravel * 0.72
  const lower = (1 - openness) * lidTravel * 0.28
  const catchMain = softContact ? 2.2 : 3.4
  const opening = innerOpeningPath(shape, x, y, eyeR, openness, side)
  const isSleep = shape === 'sleep'
  const showPupil = !isSleep
  const pR =
    shape === 'squint' ? pupilR * 0.72 : shape === 'sad' ? pupilR * 0.82 : pupilR
  const catchScale = shape === 'squint' ? 0.7 : shape === 'soft' ? 1.15 : 1
  const shadowOp = isSleep
    ? softContact
      ? 0.06
      : 0.1
    : softContact
      ? 0.12
      : 0.18

  return (
    <g>
      <clipPath id={`${id}-ball`}>
        <circle cx={x} cy={y} r={eyeR} />
      </clipPath>
      <clipPath id={`${id}-open`}>
        <path d={opening} />
      </clipPath>
      <ellipse
        cx={x + 0.4}
        cy={y + eyeR * 0.18}
        rx={eyeR * 0.96}
        ry={eyeR * 0.9}
        fill={`rgba(40, 70, 130, ${shadowOp})`}
      />
      <g clipPath={`url(#${id}-ball)`}>
        {shape !== 'round' ? (
          <circle cx={x} cy={y} r={eyeR + 0.5} fill={lidFill} />
        ) : null}
        <g clipPath={`url(#${id}-open)`}>
          <circle cx={x} cy={y} r={eyeR} fill={`url(#${uid}-eye)`} />
          <ellipse
            cx={x + 1}
            cy={y + eyeR * 0.45}
            rx={eyeR * 0.8}
            ry={eyeR * 0.5}
            fill="rgba(120, 150, 190, 0.16)"
          />
          {showPupil ? (
            <circle cx={x + px} cy={y + py} r={pR} fill={`url(#${uid}-pupil)`} />
          ) : null}
          {showPupil && softContact ? (
            <circle
              cx={x + px + pR * 0.22}
              cy={y + py - pR * 0.38}
              r={catchMain * catchScale}
              fill="white"
              opacity={0.95}
            />
          ) : null}
          {showPupil && !softContact ? (
            <>
              <circle
                cx={x + px - 3.5}
                cy={y + py - 3.8}
                r={3.4 * catchScale}
                fill="white"
                opacity={0.96}
              />
              <circle
                cx={x + px + 3.0}
                cy={y + py + 2.6}
                r={1.3 * catchScale}
                fill="white"
                opacity={shape === 'soft' ? 0.9 : 0.72}
              />
            </>
          ) : null}
          {shape === 'round' ? (
            <>
              <rect
                x={x - eyeR - 2}
                y={y - eyeR - 3}
                width={eyeR * 2 + 4}
                height={upper + 3}
                fill={lidFill}
              />
              <rect
                x={x - eyeR - 2}
                y={y + eyeR - lower}
                width={eyeR * 2 + 4}
                height={lower + 3}
                fill={lidFill}
              />
            </>
          ) : null}
        </g>
      </g>
      {isSleep ? (
        <path
          d={`M ${x - eyeR * 0.88} ${y + eyeR * 0.1} Q ${x} ${y - eyeR * 0.2} ${x + eyeR * 0.88} ${y + eyeR * 0.1}`}
          fill="none"
          stroke="rgba(55, 75, 120, 0.55)"
          strokeWidth={eyeR * 0.15}
          strokeLinecap="round"
        />
      ) : (
        <path
          d={opening}
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth={0.7}
        />
      )}
    </g>
  )
}


function SlotAO({
  uid,
  layout,
  intensity,
  gentle = false,
}: {
  uid: string
  layout: ReturnType<typeof puzzleLayout>
  intensity: number
  gentle?: boolean
}) {
  const sides = (['top', 'right', 'bottom', 'left'] as const).filter(
    (s) => layout.edges[s] === 'input',
  )
  if (sides.length === 0) return null
  return (
    <g>
      <defs>
        {sides.map((side) => {
          const h = layout.hubs[side]
          return (
            <radialGradient
              key={side}
              id={`${uid}-slot-${side}`}
              gradientUnits="userSpaceOnUse"
              cx={h.x}
              cy={h.y}
              r={gentle ? Math.max(h.rx, h.ry) * 1.05 : layout.r * 1.15}
            >
              {gentle ? (
                <>
                  <stop
                    offset="0%"
                    stopColor="rgba(90, 140, 210, 0.16)"
                    stopOpacity={0.7 * intensity}
                  />
                  <stop offset="60%" stopColor="rgba(90, 140, 210, 0.05)" />
                  <stop offset="100%" stopColor="rgba(90, 140, 210, 0)" />
                </>
              ) : (
                <>
                  <stop
                    offset="0%"
                    stopColor="rgba(30, 60, 110, 0.42)"
                    stopOpacity={0.85 * intensity}
                  />
                  <stop offset="70%" stopColor="rgba(30, 60, 110, 0.12)" />
                  <stop offset="100%" stopColor="rgba(30, 60, 110, 0)" />
                </>
              )}
            </radialGradient>
          )
        })}
      </defs>
      {sides.map((side) => {
        const h = layout.hubs[side]
        return (
          <ellipse
            key={side}
            cx={h.x}
            cy={h.y}
            rx={gentle ? h.rx * 1.05 : layout.r * 1.12}
            ry={gentle ? h.ry * 1.05 : layout.r * 1.12}
            fill={`url(#${uid}-slot-${side})`}
          />
        )
      })}
    </g>
  )
}

function NeckAO({ layout }: { layout: ReturnType<typeof puzzleLayout> }) {
  const sides = (['top', 'right', 'bottom', 'left'] as const).filter(
    (s) => layout.edges[s] === 'output',
  )
  const inward: Record<EdgeSide, { x: number; y: number }> = {
    top: { x: 0, y: 1 },
    right: { x: -1, y: 0 },
    bottom: { x: 0, y: -1 },
    left: { x: 1, y: 0 },
  }
  return (
    <g>
      {sides.map((side) => {
        const m = layout.mid[side]
        const v = inward[side]
        const horiz = side === 'top' || side === 'bottom'
        return (
          <ellipse
            key={side}
            cx={m.x + v.x * 3}
            cy={m.y + v.y * 3}
            rx={horiz ? layout.r * 0.95 : 4.5}
            ry={horiz ? 4.5 : layout.r * 0.95}
            fill="rgba(30, 60, 110, 0.2)"
          />
        )
      })}
    </g>
  )
}

function BackMark({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g opacity={0.35}>
      <circle cx={cx} cy={cy} r={18} fill="none" stroke={color} strokeWidth={3} />
      <circle cx={cx} cy={cy} r={6} fill={color} />
    </g>
  )
}
