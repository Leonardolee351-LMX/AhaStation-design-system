import type { EdgeForm, EdgeFormMap, EdgeKind, EdgeMap, EdgeSide, LightParams } from './types.ts'
import { DEFAULT_EDGES } from './interfaces.ts'

/**
 * L0 contract, kept for bite alignment on the standard profile:
 * - Interfaces live only on the four edges.
 * - r = side × 0.25. Input and output are mirrors through the shared edge,
 *   so body edges still coincide (pieceCssStep = side).
 *
 * Visual softening (fidelity pass):
 * The silhouette is a rounded clay body smoothly unioned with output bulbs
 * and smoothly subtracted by input cups. Circle centers are offset slightly
 * outward (output) / inward (input) by the same δ so mating circles still
 * coincide in world space. Neck blends come from a smooth-min / smooth-max
 * (fillet), not from a welded semicircle.
 *
 * The `hero` profile is a visual-only silhouette for the main agent, built
 * from the official flat sheet’s form language: a rounded rectangle with
 * relatively straight sides and classic ~2/3-circle knobs / sockets (same
 * radius on all four sides, short neck at the edge). Outer-contour corners
 * get modest rounding only; tabs themselves are circular caps, not melted
 * bumps. Other boards keep `standard` so their bite geometry is unchanged.
 *
 * Hero radius is measured from the silhouette sheet (r / body ≈ 60/369 ≈
 * 0.1626), not L0’s 0.25, which made tabs too large. Centers stay on edge
 * midpoints; a documented neck offset (d = r × 0.22) is mirrored for
 * convex / concave so bite can still align later.
 */

export const GEOMETRY = {
  side: 100,
  radiusRatio: 0.25,
  /** Outward/inward center offset, as a fraction of r. */
  centerOffsetRatio: 0.32,
  /** Smooth union / subtraction radius (clay neck). */
  blend: 6.5,
  /** Rounded-box corner of the body. */
  corner: 22,
  pad: 50,
  /** Marching-squares resolution along the viewBox. */
  traceRes: 160,
  /** Ramer–Douglas–Peucker epsilon in viewBox units. */
  simplify: 0.18,
} as const

export type GeometryProfile = 'standard' | 'hero'

/** Official hero still — visual silhouette only. Linear units are for side=100. */
export const HERO_GEOMETRY = {
  /**
   * Tab / socket radius as a fraction of body side, measured from the
   * official flat silhouette sheet (r = 59.78, body = 369).
   * Shared by all four edges. Not L0’s 0.25.
   */
  radiusRatio: 60 / 369,
  /**
   * Center offset as a fraction of r. Positive offset puts a convex
   * center just outside the edge and a concave center just inside,
   * so each feature is a ~2/3-circle cap with a short neck.
   * Mating: output +d outward, input +d inward, same r.
   */
  neckOffsetRatio: 0.22,
  /** Modest rounding of outer-contour corners only, in side=100 units. */
  corner: 16,
  pad: 50,
  /**
   * Horizontal scale of the hero body only (height stays `side`).
   * ~8% wider pancake; tabs keep the same 2/3-circle radius.
   */
  bodyScaleX: 1.08,
} as const


/**
 * Lightweight procedural extrusion for the main/hero agent only.
 * Units are for side=100 (same as HERO_GEOMETRY). A rounded bevel
 * is inset (bevelOffset = -bevelSize) so the outer rim stays on the
 * 2/3-circle path. Concave edges are closed at the back by a second
 * "core" extrusion (see sealConcaveEdges) so sockets have a throat
 * wall instead of punching through to the stage.
 */
export const HERO_EXTRUDE = {
  /** Target visual thickness, including bevels. */
  total: 26,
  /** How deep a concave pocket goes in from the front cap. */
  pocket: 11,
  /** Rim/core overlap, to hide the mid-depth join. */
  overlap: 1.6,
  /** Core (sealed) bevel — rounded clay edge on the solid body. */
  bevelThickness: 5,
  bevelSize: 4.5,
  /** Inset the bevel so the outer equator stays on the original path. */
  bevelOffset: -4.5,
  bevelSegments: 8,
  /** Rim (socketed) uses a milder bevel so concave necks do not self-intersect. */
  rimBevelThickness: 0,
  rimBevelSize: 0,
  rimBevelSegments: 1,
  /** Fillet radius at sharp tab/socket necks, in side=100 units. */
  neckFillet: 2.8,
  curveSegments: 56,
} as const

/**
 * Single-body filleted pancake for the main hero (AHA-3 fillet pass).
 * Units are for side=100. Mid-plane equator stays on the 2/3-circle path;
 * top and bottom caps are inset by `radius` (true edge fillet, not a chamfer).
 * 2D neck fillets are applied first so concave/convex crotches stay smooth.
 */
export const HERO_FILLET = {
  /** Straight vertical wall between the two edge fillets. */
  depth: 9,
  /** Circular fillet radius on every silhouette edge (top, bottom, necks). */
  radius: 4.2,
  /** Segments along a 90° fillet profile. High enough to read as a round, not a facet. */
  filletSegments: 18,
  /** 2D fillet at sharp tab/socket necks, should be >= radius. */
  neckFillet: 4.2,
  /** Approximate spacing when resampling the outline, in side=100 units. */
  contourSpacing: 2.2,
} as const

/** Treat concave (input) edges as flat so a back-plate can close socket throats. */
export function sealConcaveEdges(edges: EdgeMap): EdgeMap {
  return {
    top: edges.top === 'input' ? 'flat' : edges.top,
    right: edges.right === 'input' ? 'flat' : edges.right,
    bottom: edges.bottom === 'input' ? 'flat' : edges.bottom,
    left: edges.left === 'input' ? 'flat' : edges.left,
  }
}

export const HERO_POSE: { rotationX: number; rotationY: number; rotationZ: number } = {
  rotationX: -6,
  rotationY: -18,
  rotationZ: -14,
}

type Vec = { x: number; y: number }

export type InterfaceVisual = {
  offset: number
  out: number
  along: number
  blend: number
}

export type InterfaceHub = {
  x: number
  y: number
  kind: EdgeKind
  r: number
  rx: number
  ry: number
  blend: number
}

export type PuzzleLayout = {
  d: string
  side: number
  r: number
  delta: number
  fillet: number
  pad: number
  x: number
  y: number
  cx: number
  cy: number
  viewBox: string
  viewSize: number
  mid: Record<EdgeSide, Vec>
  hubs: Record<EdgeSide, InterfaceHub>
  edges: EdgeMap
  corners: { tl: number; tr: number; br: number; bl: number }
  profile: GeometryProfile
}

export function puzzleLayout(
  edges: EdgeMap = DEFAULT_EDGES,
  side: number = GEOMETRY.side,
  profile: GeometryProfile = 'standard',
): PuzzleLayout {
  const r =
    side *
    (profile === 'hero' ? HERO_GEOMETRY.radiusRatio : GEOMETRY.radiusRatio)
  const delta =
    profile === 'hero' ? r * HERO_GEOMETRY.neckOffsetRatio : r * GEOMETRY.centerOffsetRatio
  const fillet = GEOMETRY.blend * (side / GEOMETRY.side)
  const pad = GEOMETRY.pad * (side / GEOMETRY.side)
  const bodyScaleX = profile === 'hero' ? HERO_GEOMETRY.bodyScaleX : 1
  const bodyW = side * bodyScaleX
  const bodyH = side
  const x = pad - (bodyW - side) / 2
  const y = pad
  const cx = pad + side / 2
  const cy = y + bodyH / 2
  const mid: PuzzleLayout['mid'] = {
    top: { x: cx, y },
    right: { x: x + bodyW, y: cy },
    bottom: { x: cx, y: y + bodyH },
    left: { x, y: cy },
  }
  const scale = side / GEOMETRY.side
  const corner = GEOMETRY.corner * scale
  const heroCorner = HERO_GEOMETRY.corner * scale
  const corners =
    profile === 'hero'
      ? { tl: heroCorner, tr: heroCorner, br: heroCorner, bl: heroCorner }
      : { tl: corner, tr: corner, br: corner, bl: corner }

  const hubs: PuzzleLayout['hubs'] = {
    top: hubAt('top', edges.top, mid.top, r, delta, profile, scale),
    right: hubAt('right', edges.right, mid.right, r, delta, profile, scale),
    bottom: hubAt('bottom', edges.bottom, mid.bottom, r, delta, profile, scale),
    left: hubAt('left', edges.left, mid.left, r, delta, profile, scale),
  }

  const viewSize = side + pad * 2
  const d =
    profile === 'hero'
      ? heroPath(edges, mid, r, delta, bodyW, bodyH, x, y, corners)
      : tracePath(edges, mid, hubs, r, side, pad, corners, viewSize, profile)

  return {
    d,
    side,
    r,
    delta,
    fillet,
    pad,
    x,
    y,
    cx,
    cy,
    viewBox: `0 0 ${viewSize} ${viewSize}`,
    viewSize,
    mid,
    hubs,
    edges,
    corners,
    profile,
  }
}

export function pieceCssStep(svgPx: number, side: number = GEOMETRY.side): number {
  const viewSize = side + GEOMETRY.pad * (side / GEOMETRY.side) * 2
  return (side / viewSize) * svgPx
}

export function lightVector(angle: number): { x: number; y: number } {
  const rad = ((angle - 90) * Math.PI) / 180
  return { x: Math.cos(rad), y: Math.sin(rad) }
}

export function gradientPoints(light: LightParams): {
  x1: number
  y1: number
  x2: number
  y2: number
} {
  const v = lightVector(light.angle)
  const reach = 0.44 + 0.16 * light.intensity
  return {
    x1: 0.5 - v.x * reach,
    y1: 0.5 - v.y * reach,
    x2: 0.5 + v.x * reach,
    y2: 0.5 + v.y * reach,
  }
}

/** Hero body gradient: pale cyan-white at the lit side, violet-blue in form shadow. */
export function heroGradientPoints(light: LightParams): {
  x1: number
  y1: number
  x2: number
  y2: number
} {
  const v = lightVector(light.angle)
  const reach = 0.5
  return {
    x1: 0.5 + v.x * reach,
    y1: 0.5 + v.y * reach,
    x2: 0.5 - v.x * reach,
    y2: 0.5 - v.y * reach,
  }
}

/** Top output is the clay 'head' (larger outward offset). Side interfaces stay milder so slots aren't a pac-man bite and the right tab stays a soft bulge. Mating pairs (right/left, bottom/top) share the same milder offset, so bite still aligns. */
function offsetFor(side: EdgeSide, kind: EdgeKind, r: number): number {
  if (kind === 'flat') return 0
  if (side === 'top' && kind === 'output') return r * 0.34
  return r * 0.10
}

function hubAt(
  side: EdgeSide,
  kind: EdgeKind,
  mid: Vec,
  r: number,
  _delta: number,
  profile: GeometryProfile = 'standard',
  scale: number = 1,
): InterfaceHub {
  if (kind === 'flat') {
    return { x: mid.x, y: mid.y, kind, r, rx: r, ry: r, blend: 0 }
  }
  const o = outward(side)
  if (profile === 'hero') {
    const d = r * HERO_GEOMETRY.neckOffsetRatio
    const s = kind === 'output' ? 1 : -1
    return {
      x: mid.x + o.x * d * s,
      y: mid.y + o.y * d * s,
      kind,
      r,
      rx: r,
      ry: r,
      blend: 0,
    }
  }
  const delta = offsetFor(side, kind, r)
  const s = kind === 'output' ? 1 : -1
  return {
    x: mid.x + o.x * delta * s,
    y: mid.y + o.y * delta * s,
    kind,
    r,
    rx: r,
    ry: r,
    blend: GEOMETRY.blend * scale,
  }
}

function outward(side: EdgeSide): Vec {
  switch (side) {
    case 'top':
      return { x: 0, y: -1 }
    case 'right':
      return { x: 1, y: 0 }
    case 'bottom':
      return { x: 0, y: 1 }
    case 'left':
      return { x: -1, y: 0 }
  }
}


/* -------------------- Hero 2/3-circle path (explicit arcs) -------------------- */

function heroPath(
  edges: EdgeMap,
  mid: Record<EdgeSide, Vec>,
  r: number,
  d: number,
  bodyW: number,
  bodyH: number,
  x: number,
  y: number,
  corners: { tl: number; tr: number; br: number; bl: number },
): string {
  const c = corners.tl
  const w = Math.sqrt(Math.max(0, r * r - d * d))
  const cx = mid.top.x
  const cy = mid.left.y
  const large = d > 0.01 ? 1 : 0
  const parts: string[] = [`M ${fmt(x + c)} ${fmt(y)}`]

  const cornerTo = (x1: number, y1: number, rad: number) => {
    parts.push(`A ${fmt(rad)} ${fmt(rad)} 0 0 1 ${fmt(x1)} ${fmt(y1)}`)
  }
  const feature = (
    first: Vec,
    second: Vec,
    kind: EdgeKind,
    end: Vec,
  ) => {
    if (kind === 'flat') {
      parts.push(`L ${fmt(end.x)} ${fmt(end.y)}`)
      return
    }
    // Convex: long outer cap, clockwise in SVG (y-down) → sweep 1.
    // Concave: long inner cup, counter-clockwise → sweep 0.
    const sweep = kind === 'output' ? 1 : 0
    parts.push(`L ${fmt(first.x)} ${fmt(first.y)}`)
    parts.push(
      `A ${fmt(r)} ${fmt(r)} 0 ${large} ${sweep} ${fmt(second.x)} ${fmt(second.y)}`,
    )
    parts.push(`L ${fmt(end.x)} ${fmt(end.y)}`)
  }

  // Top, walking left → right
  feature(
    { x: cx - w, y },
    { x: cx + w, y },
    edges.top,
    { x: x + bodyW - c, y },
  )
  cornerTo(x + bodyW, y + c, corners.tr)

  // Right, walking top → bottom
  feature(
    { x: x + bodyW, y: cy - w },
    { x: x + bodyW, y: cy + w },
    edges.right,
    { x: x + bodyW, y: y + bodyH - c },
  )
  cornerTo(x + bodyW - c, y + bodyH, corners.br)

  // Bottom, walking right → left
  feature(
    { x: cx + w, y: y + bodyH },
    { x: cx - w, y: y + bodyH },
    edges.bottom,
    { x: x + c, y: y + bodyH },
  )
  cornerTo(x, y + bodyH - c, corners.bl)

  // Left, walking bottom → top
  feature(
    { x, y: cy + w },
    { x, y: cy - w },
    edges.left,
    { x, y: y + c },
  )
  cornerTo(x + c, y, corners.tl)
  parts.push('Z')
  return parts.join(' ')
}

/* -------------------- SDF + isoline -------------------- */

function sdRoundBox(
  px: number,
  py: number,
  cx: number,
  cy: number,
  hx: number,
  hy: number,
  rad: number,
): number {
  const dx = Math.abs(px - cx) - (hx - rad)
  const dy = Math.abs(py - cy) - (hy - rad)
  const ax = Math.max(dx, 0)
  const ay = Math.max(dy, 0)
  return Math.hypot(ax, ay) + Math.min(Math.max(dx, dy), 0) - rad
}

/** Rounded box with independent corner radii (tl, tr, br, bl). */
function sdRoundBoxVar(
  px: number,
  py: number,
  cx: number,
  cy: number,
  hx: number,
  hy: number,
  corners: { tl: number; tr: number; br: number; bl: number },
): number {
  const pdx = px - cx
  const pdy = py - cy
  const rad =
    pdx > 0
      ? pdy > 0
        ? corners.br
        : corners.tr
      : pdy > 0
        ? corners.bl
        : corners.tl
  return sdRoundBox(px, py, cx, cy, hx, hy, rad)
}

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k)
}

/** Cheap scaled-space ellipse SDF, good enough for a 0-isoline. */
function sdEllipse(px: number, py: number, cx: number, cy: number, ra: number, rb: number): number {
  if (ra <= 0 || rb <= 0) return 1e9
  const qx = (px - cx) / ra
  const qy = (py - cy) / rb
  return (Math.hypot(qx, qy) - 1) * Math.min(ra, rb)
}

function makeSdf(
  edges: EdgeMap,
  _mid: Record<EdgeSide, Vec>,
  hubs: Record<EdgeSide, InterfaceHub>,
  r: number,
  side: number,
  pad: number,
  corners: { tl: number; tr: number; br: number; bl: number },
  profile: GeometryProfile,
): (x: number, y: number) => number {
  const cx = pad + side / 2
  const cy = pad + side / 2
  const k = GEOMETRY.blend
  const sides: EdgeSide[] = ['top', 'right', 'bottom', 'left']
  return (x, y) => {
    let d = sdRoundBoxVar(x, y, cx, cy, side / 2, side / 2, corners)
    for (const s of sides) {
      const kind = edges[s]
      if (kind === 'flat') continue
      const h = hubs[s]
      const dc =
        profile === 'hero'
          ? sdEllipse(x, y, h.x, h.y, h.rx, h.ry)
          : Math.hypot(x - h.x, y - h.y) - r
      const blend = profile === 'hero' ? h.blend : k
      d = kind === 'output' ? smin(d, dc, blend) : smax(d, -dc, blend)
    }
    return d
  }
}

function tracePath(
  edges: EdgeMap,
  mid: Record<EdgeSide, Vec>,
  hubs: Record<EdgeSide, InterfaceHub>,
  r: number,
  side: number,
  pad: number,
  corners: { tl: number; tr: number; br: number; bl: number },
  viewSize: number,
  profile: GeometryProfile,
): string {
  const sdf = makeSdf(edges, mid, hubs, r, side, pad, corners, profile)
  const n = GEOMETRY.traceRes
  const step = viewSize / n
  const grid: number[][] = []
  for (let j = 0; j <= n; j++) {
    const row = new Array<number>(n + 1)
    const y = j * step
    for (let i = 0; i <= n; i++) row[i] = sdf(i * step, y)
    grid.push(row)
  }

  const segs: [Vec, Vec][] = []
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const v0 = grid[j][i]
      const v1 = grid[j][i + 1]
      const v2 = grid[j + 1][i + 1]
      const v3 = grid[j + 1][i]
      let bits = 0
      if (v0 < 0) bits |= 1
      if (v1 < 0) bits |= 2
      if (v2 < 0) bits |= 4
      if (v3 < 0) bits |= 8
      if (bits === 0 || bits === 15) continue
      const x0 = i * step
      const y0 = j * step
      const x1 = x0 + step
      const y1 = y0 + step
      const crosses: Vec[] = []
      if (((bits >> 0) & 1) !== ((bits >> 1) & 1)) {
        crosses.push(lerp2(x0, y0, v0, x1, y0, v1))
      }
      if (((bits >> 1) & 1) !== ((bits >> 2) & 1)) {
        crosses.push(lerp2(x1, y0, v1, x1, y1, v2))
      }
      if (((bits >> 3) & 1) !== ((bits >> 2) & 1)) {
        crosses.push(lerp2(x0, y1, v3, x1, y1, v2))
      }
      if (((bits >> 0) & 1) !== ((bits >> 3) & 1)) {
        crosses.push(lerp2(x0, y0, v0, x0, y1, v3))
      }
      if (crosses.length === 2) segs.push([crosses[0], crosses[1]])
      else if (crosses.length === 4) {
        segs.push([crosses[0], crosses[1]])
        segs.push([crosses[2], crosses[3]])
      }
    }
  }

  const loops = stitch(segs)
  if (loops.length === 0) return ''
  let loop = loops.reduce((a, b) => (Math.abs(area(a)) >= Math.abs(area(b)) ? a : b))
  if (area(loop) < 0) loop = loop.reverse()
  const eps = GEOMETRY.simplify
  loop = simplify(loop, eps)
  return toPath(loop)
}

function lerp2(
  x0: number,
  y0: number,
  v0: number,
  x1: number,
  y1: number,
  v1: number,
): Vec {
  const t = v0 === v1 ? 0.5 : v0 / (v0 - v1)
  const u = Math.min(1, Math.max(0, t))
  return { x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u }
}

function keyOf(p: Vec): string {
  return `${p.x.toFixed(4)},${p.y.toFixed(4)}`
}

function stitch(segs: [Vec, Vec][]): Vec[][] {
  const adj = new Map<string, Vec[]>()
  const ptof = new Map<string, Vec>()
  const add = (a: Vec, b: Vec) => {
    const ka = keyOf(a)
    const list = adj.get(ka)
    if (list) list.push(b)
    else adj.set(ka, [b])
    ptof.set(ka, a)
  }
  for (const [a, b] of segs) {
    add(a, b)
    add(b, a)
  }

  const used = new Set<string>()
  const loops: Vec[][] = []
  for (const start of ptof.keys()) {
    if (used.has(start)) continue
    const loop: Vec[] = [ptof.get(start)!]
    used.add(start)
    let cur = start
    let prev = ''
    for (let step = 0; step < ptof.size + 2; step++) {
      const nbs = adj.get(cur) ?? []
      let next: Vec | undefined
      for (const n of nbs) {
        const kn = keyOf(n)
        if (kn === prev) continue
        if (used.has(kn) && kn !== start) continue
        next = n
        break
      }
      if (!next) break
      const kn = keyOf(next)
      if (kn === start) {
        loops.push(loop)
        break
      }
      loop.push(next)
      prev = cur
      cur = kn
      used.add(cur)
    }
  }
  return loops
}

function area(loop: Vec[]): number {
  let a = 0
  const n = loop.length
  for (let i = 0; i < n; i++) {
    const p = loop[i]
    const q = loop[(i + 1) % n]
    a += p.x * q.y - q.x * p.y
  }
  return a / 2
}

function simplify(points: Vec[], eps: number): Vec[] {
  if (points.length <= 3) return points
  const pts = points[0] === points[points.length - 1] ? points.slice(0, -1) : points
  const closed = rdpClosed(pts, eps)
  return closed
}

function rdpClosed(pts: Vec[], eps: number): Vec[] {
  // Apply RDP on the polyline, keeping the first point and wrapping.
  const n = pts.length
  const keep = new Array<boolean>(n).fill(false)
  keep[0] = true
  keep[n - 1] = true
  const stack: [number, number][] = [[0, n - 1]]
  // Also split at a far point so a closed loop isn't collapsed.
  let far = 0
  let farD = 0
  const c = centroid(pts)
  for (let i = 1; i < n - 1; i++) {
    const d = Math.hypot(pts[i].x - c.x, pts[i].y - c.y)
    if (d > farD) {
      farD = d
      far = i
    }
  }
  keep[far] = true
  stack.push([0, far], [far, n - 1])

  while (stack.length) {
    const [s, e] = stack.pop()!
    let maxD = 0
    let idx = s
    for (let i = s + 1; i < e; i++) {
      const d = distLine(pts[i], pts[s], pts[e])
      if (d > maxD) {
        maxD = d
        idx = i
      }
    }
    if (maxD > eps) {
      keep[idx] = true
      stack.push([s, idx], [idx, e])
    }
  }
  return pts.filter((_, i) => keep[i])
}

function centroid(pts: Vec[]): Vec {
  let x = 0
  let y = 0
  for (const p of pts) {
    x += p.x
    y += p.y
  }
  return { x: x / pts.length, y: y / pts.length }
}

function distLine(p: Vec, a: Vec, b: Vec): number {
  const vx = b.x - a.x
  const vy = b.y - a.y
  const len2 = vx * vx + vy * vy
  if (len2 === 0) return Math.hypot(p.x - a.x, p.y - a.y)
  const t = Math.min(1, Math.max(0, ((p.x - a.x) * vx + (p.y - a.y) * vy) / len2))
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy))
}

function toPath(loop: Vec[]): string {
  if (loop.length === 0) return ''
  const parts = [`M ${fmt(loop[0].x)} ${fmt(loop[0].y)}`]
  for (let i = 1; i < loop.length; i++) {
    parts.push(`L ${fmt(loop[i].x)} ${fmt(loop[i].y)}`)
  }
  parts.push('Z')
  return parts.join(' ')
}


/* -------------------- Continuous edge morph (hero) -------------------- */

export type EdgeAmountMap = Record<EdgeSide, number>

export function formToAmount(form: EdgeForm): number {
  if (form === 'convex') return 1
  if (form === 'concave') return -1
  return 0
}

export function kindToAmount(kind: EdgeKind): number {
  if (kind === 'output') return 1
  if (kind === 'input') return -1
  return 0
}

export function amountsFromForms(forms: EdgeFormMap): EdgeAmountMap {
  return {
    top: formToAmount(forms.top),
    right: formToAmount(forms.right),
    bottom: formToAmount(forms.bottom),
    left: formToAmount(forms.left),
  }
}

export function amountsFromEdges(edges: EdgeMap): EdgeAmountMap {
  return {
    top: kindToAmount(edges.top),
    right: kindToAmount(edges.right),
    bottom: kindToAmount(edges.bottom),
    left: kindToAmount(edges.left),
  }
}

export function amountToKind(amount: number): EdgeKind {
  if (amount > 0.33) return 'output'
  if (amount < -0.33) return 'input'
  return 'flat'
}

/**
 * Hero silhouette with continuous tab amounts in [-1, 1]
 * (concave … flat … convex). Used to morph 2/3-circle knobs / sockets.
 */
export function puzzleLayoutFromAmounts(
  amounts: EdgeAmountMap,
  side: number = GEOMETRY.side,
  profile: GeometryProfile = 'hero',
): PuzzleLayout {
  const edges: EdgeMap = {
    top: amountToKind(amounts.top),
    right: amountToKind(amounts.right),
    bottom: amountToKind(amounts.bottom),
    left: amountToKind(amounts.left),
  }
  const layout = puzzleLayout(edges, side, profile)
  if (profile === 'hero') {
    const bodyScaleX = HERO_GEOMETRY.bodyScaleX
    const bodyW = side * bodyScaleX
    const bodyH = side
    const x = layout.x
    const y = layout.y
    layout.d = heroPathFromAmounts(
      amounts,
      layout.mid,
      layout.r,
      layout.delta,
      bodyW,
      bodyH,
      x,
      y,
      layout.corners,
    )
  }
  return layout
}

function heroPathFromAmounts(
  amounts: EdgeAmountMap,
  mid: Record<EdgeSide, Vec>,
  r: number,
  d: number,
  bodyW: number,
  bodyH: number,
  x: number,
  y: number,
  corners: { tl: number; tr: number; br: number; bl: number },
): string {
  const c = corners.tl
  const cx = mid.top.x
  const cy = mid.left.y
  const parts: string[] = [`M ${fmt(x + c)} ${fmt(y)}`]

  const cornerTo = (x1: number, y1: number, rad: number) => {
    parts.push(`A ${fmt(rad)} ${fmt(rad)} 0 0 1 ${fmt(x1)} ${fmt(y1)}`)
  }

  const feature = (
    first: (w: number) => Vec,
    second: (w: number) => Vec,
    amt: number,
    end: Vec,
  ) => {
    const k = Math.min(1, Math.abs(amt))
    if (k < 0.012) {
      parts.push(`L ${fmt(end.x)} ${fmt(end.y)}`)
      return
    }
    // Slight ease so the tab grows in volume, not as a harsh sliver.
    const grow = Math.pow(k, 0.82)
    const rEff = r * grow
    const dEff = d * grow
    const wEff = Math.sqrt(Math.max(0, rEff * rEff - dEff * dEff))
    const large = dEff > 0.01 ? 1 : 0
    const sweep = amt > 0 ? 1 : 0
    const a = first(wEff)
    const b = second(wEff)
    parts.push(`L ${fmt(a.x)} ${fmt(a.y)}`)
    parts.push(`A ${fmt(rEff)} ${fmt(rEff)} 0 ${large} ${sweep} ${fmt(b.x)} ${fmt(b.y)}`)
    parts.push(`L ${fmt(end.x)} ${fmt(end.y)}`)
  }

  feature(
    (w) => ({ x: cx - w, y }),
    (w) => ({ x: cx + w, y }),
    amounts.top,
    { x: x + bodyW - c, y },
  )
  cornerTo(x + bodyW, y + c, corners.tr)

  feature(
    (w) => ({ x: x + bodyW, y: cy - w }),
    (w) => ({ x: x + bodyW, y: cy + w }),
    amounts.right,
    { x: x + bodyW, y: y + bodyH - c },
  )
  cornerTo(x + bodyW - c, y + bodyH, corners.br)

  feature(
    (w) => ({ x: cx + w, y: y + bodyH }),
    (w) => ({ x: cx - w, y: y + bodyH }),
    amounts.bottom,
    { x: x + c, y: y + bodyH },
  )
  cornerTo(x, y + bodyH - c, corners.bl)

  feature(
    (w) => ({ x, y: cy + w }),
    (w) => ({ x, y: cy - w }),
    amounts.left,
    { x, y: y + c },
  )
  cornerTo(x + c, y, corners.tl)
  parts.push('Z')
  return parts.join(' ')
}


/**
 * Fixed-topology hero outline samples (centered, Y-up, CCW).
 * Each side reserves a constant number of points in the official tab slot,
 * so a knob growing from flat only moves vertices — it never adds or removes
 * them. Used to morph the filleted solid without retessellating.
 */
export const HERO_CONTOUR = {
  /** Intermediate points on each 90° body corner (excluding the two ends). */
  cornerSegs: 10,
  /** Points along each flank, excluding the corner and tab-slot ends. */
  flankSegs: 12,
  /** Points across the reserved tab slot, including both ends. Odd so the peak sits on a vertex. */
  tabSegs: 33,
} as const

export function heroContourCount(): number {
  const { cornerSegs, flankSegs, tabSegs } = HERO_CONTOUR
  return 4 * (flankSegs + (tabSegs - 1) + flankSegs + cornerSegs)
}

/**
 * Official hero silhouette as a closed CCW polyline of fixed length
 * (`heroContourCount()`), in centered Y-up units matching `shapeFromPath`.
 */
export function sampleHeroContour(
  amounts: EdgeAmountMap,
  side: number = GEOMETRY.side,
): Vec[] {
  const r = side * HERO_GEOMETRY.radiusRatio
  const d = r * HERO_GEOMETRY.neckOffsetRatio
  const c = HERO_GEOMETRY.corner * (side / GEOMETRY.side)
  const hw = (side * HERO_GEOMETRY.bodyScaleX) / 2
  const hh = side / 2
  const { cornerSegs, flankSegs, tabSegs } = HERO_CONTOUR
  const wFull = Math.sqrt(Math.max(0, r * r - d * d))

  const pts: Vec[] = []

  const push = (x: number, y: number) => {
    pts.push({ x, y })
  }

  const addLine = (x0: number, y0: number, x1: number, y1: number, segs: number, includeStart: boolean) => {
    const start = includeStart ? 0 : 1
    for (let i = start; i <= segs; i++) {
      const t = i / segs
      push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)
    }
  }

  const addCorner = (
    cx: number,
    cy: number,
    a0: number,
    a1: number,
    includeStart: boolean,
  ) => {
    const start = includeStart ? 0 : 1
    for (let i = start; i <= cornerSegs; i++) {
      const t = i / cornerSegs
      const a = a0 + (a1 - a0) * t
      push(cx + Math.cos(a) * c, cy + Math.sin(a) * c)
    }
  }

  // Sample the reserved tab slot as a graph over the edge: each vertex keeps
  // its tangent coordinate and only moves along the outward axis as the
  // 2/3-circle grows. Convex uses the outer major cap; concave the inner cup.
  const addTab = (
    midX: number,
    midY: number,
    tx: number,
    ty: number,
    ox: number,
    oy: number,
    amt: number,
    includeStart: boolean,
  ) => {
    const k = Math.min(1, Math.abs(amt))
    const grow = k < 0.012 ? 0 : Math.pow(k, 0.82)
    const sign = amt >= 0 ? 1 : -1
    const rEff = r * grow
    const dEff = d * grow
    const wEff = wFull * grow
    const start = includeStart ? 0 : 1
    for (let i = start; i <= tabSegs - 1; i++) {
      const u = i / (tabSegs - 1)
      const s = -wFull + 2 * wFull * u
      let h = 0
      if (grow > 0 && Math.abs(s) < wEff - 1e-8) {
        const rad = Math.sqrt(Math.max(0, rEff * rEff - s * s))
        h = sign * (dEff + rad)
      }
      push(midX + tx * s + ox * h, midY + ty * s + oy * h)
    }
  }

  // Start: end of top-left corner / start of top edge, CCW.
  // TL corner center is (-hw+c, hh-c); the top-edge end of that corner is (-hw+c, hh).
  push(-hw + c, hh)

  // Top (left → right), outward +Y
  addLine(-hw + c, hh, -wFull, hh, flankSegs, false)
  addTab(0, hh, 1, 0, 0, 1, amounts.top, false)
  addLine(wFull, hh, hw - c, hh, flankSegs, false)
  // TR corner: from (hw-c, hh) to (hw, hh-c). Center (hw-c, hh-c). a: π/2 → 0
  addCorner(hw - c, hh - c, Math.PI / 2, 0, false)

  // Right (top → bottom), outward +X
  addLine(hw, hh - c, hw, wFull, flankSegs, false)
  addTab(hw, 0, 0, -1, 1, 0, amounts.right, false)
  addLine(hw, -wFull, hw, -hh + c, flankSegs, false)
  // BR corner: (hw, -hh+c) → (hw-c, -hh). Center (hw-c, -hh+c). a: 0 → -π/2
  addCorner(hw - c, -hh + c, 0, -Math.PI / 2, false)

  // Bottom (right → left), outward -Y
  addLine(hw - c, -hh, wFull, -hh, flankSegs, false)
  addTab(0, -hh, -1, 0, 0, -1, amounts.bottom, false)
  addLine(-wFull, -hh, -hw + c, -hh, flankSegs, false)
  // BL corner: (-hw+c, -hh) → (-hw, -hh+c). Center (-hw+c, -hh+c). a: -π/2 → -π
  addCorner(-hw + c, -hh + c, -Math.PI / 2, -Math.PI, false)

  // Left (bottom → top), outward -X
  addLine(-hw, -hh + c, -hw, -wFull, flankSegs, false)
  addTab(-hw, 0, 0, 1, -1, 0, amounts.left, false)
  addLine(-hw, wFull, -hw, hh - c, flankSegs, false)
  // TL corner: (-hw, hh-c) → (-hw+c, hh). Center (-hw+c, hh-c). a: π → π/2
  // Exclude the final endpoint — it is the first point we pushed.
  {
    const cx = -hw + c
    const cy = hh - c
    const a0 = Math.PI
    const a1 = Math.PI / 2
    for (let i = 1; i < cornerSegs; i++) {
      const t = i / cornerSegs
      const a = a0 + (a1 - a0) * t
      push(cx + Math.cos(a) * c, cy + Math.sin(a) * c)
    }
  }

  // The walk above is clockwise in Y-up (it follows the SVG Y-down path).
  // Reverse in place, keeping the same start, so the mid-plane is CCW and
  // +Z cap triangles face the camera.
  if (pts.length > 2) {
    const start = pts[0]
    pts.reverse()
    pts.pop()
    pts.unshift(start)
  }

  return pts
}

function fmt(n: number): string {
  return Number(n.toFixed(3)).toString()
}

export function paintId(base: string, slot: string): string {
  return `${base}-${slot}`
}
