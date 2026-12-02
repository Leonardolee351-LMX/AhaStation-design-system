import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { HERO_FILLET, type HeroBodyPaint } from '../rules/index.ts'

/**
 * Build a thin pancake solid whose mid-plane follows `shape` and whose
 * top/bottom/side edges are a circular fillet (Rhino-style, not a chamfer).
 */
export function buildFilletedSolid(
  shape: THREE.Shape,
  opts?: {
    depth?: number
    radius?: number
    filletSegments?: number
    neckFillet?: number
    contourSpacing?: number
  },
): THREE.BufferGeometry {
  const depth = opts?.depth ?? HERO_FILLET.depth
  const radius = opts?.radius ?? HERO_FILLET.radius
  const filletSegs = opts?.filletSegments ?? HERO_FILLET.filletSegments
  const neck = opts?.neckFillet ?? HERO_FILLET.neckFillet
  const spacing = opts?.contourSpacing ?? HERO_FILLET.contourSpacing

  const filleted = filletSharpCorners(shape, neck)
  let pts = filleted.getPoints(96)
  pts = dedupeClosed(pts)
  if (signedArea(pts) < 0) pts = pts.reverse()
  pts = resampleClosed(pts, spacing)
  if (pts.length < 8) {
    return new THREE.BufferGeometry()
  }

  const samples = withOutwardNormals(pts)
  const rings: THREE.Vector3[][] = []
  const ringNormals: THREE.Vector3[][] = []

  const pushRing = (
    angle: number,
    zWall: number,
    zSign: number,
  ) => {
    const ring: THREE.Vector3[] = []
    const nrm: THREE.Vector3[] = []
    const ca = Math.cos(angle)
    const sa = Math.sin(angle)
    for (const s of samples) {
      // Fillet center sits inward from the equator by R, at the top/bottom of the wall.
      const px = s.p.x - s.n.x * radius * (1 - ca)
      const py = s.p.y - s.n.y * radius * (1 - ca)
      const pz = zWall + zSign * radius * sa
      ring.push(new THREE.Vector3(px, py, pz))
      nrm.push(new THREE.Vector3(s.n.x * ca, s.n.y * ca, zSign * sa).normalize())
    }
    rings.push(ring)
    ringNormals.push(nrm)
  }

  const half = depth / 2
  // Bottom cap edge (inset) → bottom fillet → wall → top fillet → top cap edge
  pushRing(Math.PI / 2, -half, -1)
  for (let i = filletSegs - 1; i >= 0; i--) {
    const a = (i / filletSegs) * (Math.PI / 2)
    pushRing(a, -half, -1)
  }
  for (let i = 0; i <= filletSegs; i++) {
    const a = (i / filletSegs) * (Math.PI / 2)
    pushRing(a, half, 1)
  }

  const positions: number[] = []
  const normals: number[] = []
  const nPts = samples.length
  const nRings = rings.length

  const addTri = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    na: THREE.Vector3,
    nb: THREE.Vector3,
    nc: THREE.Vector3,
  ) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
    normals.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nc.x, nc.y, nc.z)
  }

  for (let r = 0; r < nRings - 1; r++) {
    for (let i = 0; i < nPts; i++) {
      const j = (i + 1) % nPts
      const a = rings[r][i]
      const b = rings[r][j]
      const c = rings[r + 1][i]
      const d = rings[r + 1][j]
      const na = ringNormals[r][i]
      const nb = ringNormals[r][j]
      const nc = ringNormals[r + 1][i]
      const nd = ringNormals[r + 1][j]
      addTri(a, b, d, na, nb, nd)
      addTri(a, d, c, na, nd, nc)
    }
  }

  // Caps (inset rings at the two ends)
  const top = rings[nRings - 1]
  const bot = rings[0]
  const top2 = top.map((p) => new THREE.Vector2(p.x, p.y))
  const faces = THREE.ShapeUtils.triangulateShape(top2, [])
  const up = new THREE.Vector3(0, 0, 1)
  const down = new THREE.Vector3(0, 0, -1)
  for (const f of faces) {
    addTri(top[f[0]], top[f[1]], top[f[2]], up, up, up)
    addTri(bot[f[0]], bot[f[2]], bot[f[1]], down, down, down)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  return geo
}

/** Parse a rule-driven SVG path into a centered, Y-up Three.Shape. */
export function shapeFromPath(d: string, cx: number, cy: number): THREE.Shape {
  const loader = new SVGLoader()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><g transform="translate(${-cx} ${cy}) scale(1 -1)"><path fill="black" d="${d}"/></g></svg>`
  const data = loader.parse(svg)
  const shapes: THREE.Shape[] = []
  for (const path of data.paths) {
    shapes.push(...path.toShapes())
  }
  if (shapes.length === 0) {
    throw new Error('hero path produced no shapes')
  }
  return shapes[0]
}


function ensureColorAttr(geo: THREE.BufferGeometry, count: number): Float32Array {
  const existing = geo.attributes.color
  if (
    existing &&
    existing.count === count &&
    existing.array instanceof Float32Array &&
    existing.array.length === count * 3
  ) {
    return existing.array
  }
  const col = new Float32Array(count * 3)
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return col
}

export function paintClayColors(
  geo: THREE.BufferGeometry,
  side: number,
  lit: THREE.Color,
  mid: THREE.Color,
  shade: THREE.Color,
) {
  const pos = geo.attributes.position
  const nrm = geo.attributes.normal
  const col = ensureColorAttr(geo, pos.count)
  const c = new THREE.Color()
  const white = new THREE.Color('#FFFFFF')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const t = clamp01(0.5 - (x / side) * 0.88 + (y / side) * 0.42)
    if (t < 0.42) c.lerpColors(shade, mid, t / 0.42)
    else c.lerpColors(mid, lit, (t - 0.42) / 0.58)
    // One crisp milky highlight on the upper-left of the front cap.
    const hx = (x / side + 0.18) / 0.4
    const hy = (y / side - 0.16) / 0.3
    const front = nrm ? Math.max(0, nrm.getZ(i)) : 1
    const hl = Math.exp(-(hx * hx + hy * hy)) * (0.5 + 0.5 * front)
    c.lerp(white, 0.62 * hl)
    // Keep the back slightly quieter, never dark.
    const back = clamp01(-z / (side * 0.2)) * 0.035
    c.multiplyScalar(1 - back)
    col[i * 3] = c.r
    col[i * 3 + 1] = c.g
    col[i * 3 + 2] = c.b
  }
  ;(geo.attributes.color as THREE.BufferAttribute).needsUpdate = true
}

export function paintHeroBody(
  geo: THREE.BufferGeometry,
  side: number,
  kind: HeroBodyPaint = 'official',
  fromKind?: HeroBodyPaint,
  mix = 1,
) {
  const m = clamp01(mix)
  if (!fromKind || fromKind === kind || m >= 0.995) {
    paintHeroBodyKind(geo, side, kind)
    return
  }
  const pos = geo.attributes.position
  const nrm = geo.attributes.normal
  const col = ensureColorAttr(geo, pos.count)
  const a = new THREE.Color()
  const b = new THREE.Color()
  const c = new THREE.Color()
  const white = new THREE.Color('#FFFFFF')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    sampleHeroPaint(fromKind, x / side, y / side, a)
    sampleHeroPaint(kind, x / side, y / side, b)
    c.copy(a).lerp(b, m)
    const hx = (x / side + 0.18) / 0.4
    const hy = (y / side - 0.16) / 0.3
    const front = nrm ? Math.max(0, nrm.getZ(i)) : 1
    const hl = Math.exp(-(hx * hx + hy * hy)) * (0.5 + 0.5 * front)
    c.lerp(white, 0.62 * hl)
    const back = clamp01(-z / (side * 0.2)) * 0.035
    c.multiplyScalar(1 - back)
    col[i * 3] = c.r
    col[i * 3 + 1] = c.g
    col[i * 3 + 2] = c.b
  }
  ;(geo.attributes.color as THREE.BufferAttribute).needsUpdate = true
}

function paintHeroBodyKind(geo: THREE.BufferGeometry, side: number, kind: HeroBodyPaint) {
  const pos = geo.attributes.position
  const nrm = geo.attributes.normal
  const col = ensureColorAttr(geo, pos.count)
  const c = new THREE.Color()
  const white = new THREE.Color('#FFFFFF')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    sampleHeroPaint(kind, x / side, y / side, c)
    const hx = (x / side + 0.18) / 0.4
    const hy = (y / side - 0.16) / 0.3
    const front = nrm ? Math.max(0, nrm.getZ(i)) : 1
    const hl = Math.exp(-(hx * hx + hy * hy)) * (0.5 + 0.5 * front)
    c.lerp(white, 0.62 * hl)
    const back = clamp01(-z / (side * 0.2)) * 0.035
    c.multiplyScalar(1 - back)
    col[i * 3] = c.r
    col[i * 3 + 1] = c.g
    col[i * 3 + 2] = c.b
  }
  ;(geo.attributes.color as THREE.BufferAttribute).needsUpdate = true
}

const OFFICIAL_LIT = new THREE.Color('#F2F9FF')
const OFFICIAL_MID = new THREE.Color('#5FB0FF')
const OFFICIAL_SHADE = new THREE.Color('#486FFF')
const PAINT_YELLOW = new THREE.Color('#FFE45C')
const PAINT_YELLOW_DEEP = new THREE.Color('#FFD33A')
const PAINT_YELLOW_SOFT = new THREE.Color('#FFE99A')
const PAINT_CREAM = new THREE.Color('#FFF4C4')
const PAINT_AQUA = new THREE.Color('#6AD8E6')
const PAINT_CYAN = new THREE.Color('#5BC8E8')
const PAINT_BLUE = new THREE.Color('#5B96FF')
const PAINT_BLUE_DEEP = new THREE.Color('#3F74F2')
const PAINT_PURPLE = new THREE.Color('#8B86F8')
const PAINT_PURPLE_DEEP = new THREE.Color('#7A72F0')
const PAINT_MINT = new THREE.Color('#7EEEE0')

function gauss(nx: number, ny: number, cx: number, cy: number, rx: number, ry: number) {
  const dx = (nx - cx) / rx
  const dy = (ny - cy) / ry
  return Math.exp(-(dx * dx + dy * dy))
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

function sampleHeroPaint(kind: HeroBodyPaint, nx: number, ny: number, c: THREE.Color) {
  if (kind === 'official' || kind === 'mintTail' || kind === 'roleCollab') {
    const t = clamp01(0.5 - nx * 0.88 + ny * 0.42)
    if (t < 0.42) c.lerpColors(OFFICIAL_SHADE, OFFICIAL_MID, t / 0.42)
    else c.lerpColors(OFFICIAL_MID, OFFICIAL_LIT, (t - 0.42) / 0.58)
    if (kind === 'mintTail') {
      // Soft clay mint on the lower-right only — not a chalky overlay.
      const mintAmt = gauss(nx, ny, 0.42, -0.28, 0.55, 0.48) * 0.62
      c.lerp(PAINT_MINT, mintAmt)
      c.lerp(PAINT_AQUA, mintAmt * 0.28)
    }
    return
  }
  if (kind === 'roleCreate') {
    const down = clamp01((-ny + 0.15) / 0.85)
    c.set('#FFF3B0')
    c.lerp(PAINT_YELLOW, 0.55 + down * 0.2)
    c.lerp(PAINT_YELLOW_DEEP, down * 0.55)
    c.lerp(PAINT_CREAM, gauss(nx, ny, -0.1, 0.28, 0.55, 0.4) * 0.45)
    return
  }
  if (kind === 'roleDemand') {
    const down = clamp01((-ny + 0.1) / 0.85)
    c.set('#EDE9FF')
    c.lerp(PAINT_PURPLE, 0.42 + down * 0.28)
    c.lerp(PAINT_PURPLE_DEEP, down * 0.45)
    c.lerp(new THREE.Color('#F4F1FF'), gauss(nx, ny, -0.12, 0.3, 0.5, 0.4) * 0.4)
    return
  }
  if (kind === 'roleTool') {
    const down = clamp01((-ny + 0.1) / 0.85)
    c.set('#D9FFF4')
    c.lerp(PAINT_MINT, 0.5 + down * 0.25)
    c.lerp(new THREE.Color('#2ED9A8'), down * 0.42)
    c.lerp(new THREE.Color('#F0FFFB'), gauss(nx, ny, -0.12, 0.28, 0.5, 0.4) * 0.4)
    return
  }
  if (kind === 'roleFrost') {
    c.set('#F7F9FF')
    c.lerp(new THREE.Color('#E4ECFB'), clamp01((-ny + 0.2) / 0.9) * 0.55)
    c.lerp(new THREE.Color('#D5DFF3'), clamp01((-nx + ny) * 0.2) * 0.25)
    return
  }
  if (kind === 'design') {
    // Rich clear blue base, then regional candy blobs. Yellow never lerps
    // straight into cyan (that made the chalky lime mid-band).
    const down = clamp01((-ny + 0.15) / 0.85)
    c.lerpColors(PAINT_BLUE, PAINT_BLUE_DEEP, down * 0.7)
    c.lerp(OFFICIAL_MID, (1 - down) * 0.22)

    const mint = gauss(nx, ny, 0.42, -0.22, 0.62, 0.5) * 0.82
    const midAqua = gauss(nx, ny, 0.22, 0.02, 0.7, 0.32) * 0.5
    c.lerp(PAINT_MINT, mint)
    c.lerp(PAINT_AQUA, midAqua * (1 - smoothstep(0.22, 0.55, ny)))

    // Warm saturated yellow on the top tab and upper body; held off the left tab.
    const yellowField = smoothstep(-0.02, 0.58, ny) * (1 - 0.78 * smoothstep(-0.22, -0.52, nx))
    const tab = smoothstep(0.34, 0.58, ny)
    if (yellowField > 0.01) {
      c.lerp(PAINT_CREAM, yellowField * 0.45)
      c.lerp(PAINT_YELLOW, yellowField * 0.92)
      c.lerp(PAINT_YELLOW_DEEP, tab * yellowField * 0.35)
    }

    const left = smoothstep(-0.16, -0.5, nx) * (1 - Math.abs(ny) * 0.7)
    c.lerp(PAINT_PURPLE, clamp01(left) * 1)
    c.lerp(PAINT_PURPLE_DEEP, clamp01(left - 0.22) * 0.5)
    return
  }
  // 讲解: same family, yellow confined to the top tab, almost no purple left ear,
  // mint/cyan only on the lower-right.
  const down = clamp01((-ny + 0.1) / 0.8)
  c.lerpColors(PAINT_BLUE, PAINT_BLUE_DEEP, down * 0.55)
  c.lerp(OFFICIAL_MID, 0.28 * (1 - down))
  const mint = gauss(nx, ny, 0.48, -0.32, 0.52, 0.42) * 0.7
  c.lerp(PAINT_MINT, mint)
  c.lerp(PAINT_AQUA, mint * 0.22)
  c.lerp(PAINT_CYAN, mint * 0.12)
  const yellowField = smoothstep(0.32, 0.62, ny) * (1 - 0.55 * smoothstep(-0.15, -0.5, nx))
  if (yellowField > 0.01) {
    c.lerp(PAINT_CREAM, yellowField * 0.4)
    c.lerp(PAINT_YELLOW_SOFT, yellowField * 0.95)
    c.lerp(PAINT_YELLOW, yellowField * 0.28)
  }
  const left = smoothstep(-0.32, -0.58, nx) * (1 - Math.abs(ny) * 1.1)
  c.lerp(PAINT_PURPLE, clamp01(left) * 0.22)
}

export function clayMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.36,
    metalness: 0,
    // Light clearcoat / sheen only — high-key, must not darken the body.
    clearcoat: 0.16,
    clearcoatRoughness: 0.36,
    sheen: 0.28,
    sheenColor: new THREE.Color('#FFFFFF'),
    sheenRoughness: 0.5,
    specularIntensity: 0.55,
    envMapIntensity: 0,
    flatShading: false,
    side: THREE.FrontSide,
  })
}

export function mixHex(a: string, b: string, t: number): string {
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

export function filletSharpCorners(shape: THREE.Shape, radius: number): THREE.Shape {
  const next = new THREE.Shape()
  const pts = filletPolyline(shape.getPoints(80), radius)
  if (pts.length < 3) return shape
  next.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length; i++) next.lineTo(pts[i].x, pts[i].y)
  next.closePath()
  return next
}

function filletPolyline(raw: THREE.Vector2[], radius: number): THREE.Vector2[] {
  if (raw.length < 3 || radius <= 0) return raw.map((p) => p.clone())
  const pts = dedupeClosed(raw)
  const n = pts.length
  const out: THREE.Vector2[] = []
  const minTurn = (16 * Math.PI) / 180
  for (let i = 0; i < n; i++) {
    const prev = pts[(i + n - 1) % n]
    const curr = pts[i]
    const next = pts[(i + 1) % n]
    const v1 = curr.clone().sub(prev)
    const v2 = next.clone().sub(curr)
    const len1 = v1.length()
    const len2 = v2.length()
    if (len1 < 1e-5 || len2 < 1e-5) {
      out.push(curr.clone())
      continue
    }
    const u1 = v1.clone().multiplyScalar(1 / len1)
    const u2 = v2.clone().multiplyScalar(1 / len2)
    const cross = u1.x * u2.y - u1.y * u2.x
    const dot = Math.min(1, Math.max(-1, u1.dot(u2)))
    const turn = Math.acos(dot)
    if (turn < minTurn) {
      out.push(curr.clone())
      continue
    }
    const half = turn / 2
    const trim = Math.min(radius / Math.max(1e-4, Math.tan(half)), len1 * 0.42, len2 * 0.42)
    const r = trim * Math.tan(half)
    const p1 = curr.clone().addScaledVector(u1, -trim)
    const p2 = curr.clone().addScaledVector(u2, trim)
    const nx = cross >= 0 ? -u1.y : u1.y
    const ny = cross >= 0 ? u1.x : -u1.x
    const center = p1.clone().add(new THREE.Vector2(nx, ny).multiplyScalar(r))
    const a1 = Math.atan2(p1.y - center.y, p1.x - center.x)
    const a2 = Math.atan2(p2.y - center.y, p2.x - center.x)
    let delta = a2 - a1
    if (cross >= 0 && delta < 0) delta += Math.PI * 2
    if (cross < 0 && delta > 0) delta -= Math.PI * 2
    const steps = Math.max(4, Math.round((Math.abs(delta) / Math.PI) * 12))
    out.push(p1)
    for (let s = 1; s < steps; s++) {
      const a = a1 + (delta * s) / steps
      out.push(new THREE.Vector2(center.x + Math.cos(a) * r, center.y + Math.sin(a) * r))
    }
    out.push(p2)
  }
  return out
}

function withOutwardNormals(pts: THREE.Vector2[]): { p: THREE.Vector2; n: THREE.Vector2 }[] {
  const n = pts.length
  const edgeN: THREE.Vector2[] = []
  for (let i = 0; i < n; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % n]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.hypot(dx, dy) || 1
    // CCW contour: outward is (dy, -dx)
    edgeN.push(new THREE.Vector2(dy / len, -dx / len))
  }
  const out: { p: THREE.Vector2; n: THREE.Vector2 }[] = []
  for (let i = 0; i < n; i++) {
    const n0 = edgeN[(i + n - 1) % n]
    const n1 = edgeN[i]
    const m = new THREE.Vector2(n0.x + n1.x, n0.y + n1.y)
    if (m.lengthSq() < 1e-10) m.copy(n1)
    else {
      m.normalize()
      const d = Math.max(0.35, m.dot(n1))
      m.multiplyScalar(1 / d)
    }
    out.push({ p: pts[i], n: m })
  }
  return out
}

function resampleClosed(pts: THREE.Vector2[], spacing: number): THREE.Vector2[] {
  const n = pts.length
  const seg: number[] = [0]
  let total = 0
  for (let i = 0; i < n; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % n]
    total += a.distanceTo(b)
    seg.push(total)
  }
  const count = Math.max(24, Math.round(total / Math.max(0.6, spacing)))
  const out: THREE.Vector2[] = []
  for (let i = 0; i < count; i++) {
    const d = (i / count) * total
    let k = 0
    while (k < n && seg[k + 1] < d) k++
    const span = seg[k + 1] - seg[k] || 1
    const t = (d - seg[k]) / span
    const a = pts[k]
    const b = pts[(k + 1) % n]
    out.push(new THREE.Vector2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t))
  }
  return out
}

function dedupeClosed(raw: THREE.Vector2[]): THREE.Vector2[] {
  const pts: THREE.Vector2[] = []
  for (const p of raw) {
    const last = pts[pts.length - 1]
    if (!last || last.distanceTo(p) > 1e-4) pts.push(p.clone())
  }
  if (pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-4) pts.pop()
  return pts
}

function signedArea(pts: THREE.Vector2[]): number {
  let a = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % pts.length]
    a += p.x * q.y - q.x * p.y
  }
  return a / 2
}

function clamp01(t: number) {
  return Math.min(1, Math.max(0, t))
}

export function roundedPlate(
  width: number,
  height: number,
  depth: number,
  radius: number,
  corner = Math.min(width, height) * 0.16,
): THREE.BufferGeometry {
  const w = width / 2
  const h = height / 2
  const c = Math.min(corner, w - 0.2, h - 0.2)
  const shape = new THREE.Shape()
  shape.moveTo(-w + c, -h)
  shape.lineTo(w - c, -h)
  shape.absarc(w - c, -h + c, c, -Math.PI / 2, 0, false)
  shape.lineTo(w, h - c)
  shape.absarc(w - c, h - c, c, 0, Math.PI / 2, false)
  shape.lineTo(-w + c, h)
  shape.absarc(-w + c, h - c, c, Math.PI / 2, Math.PI, false)
  shape.lineTo(-w, -h + c)
  shape.absarc(-w + c, -h + c, c, Math.PI, Math.PI * 1.5, false)
  const r = Math.min(radius, depth * 0.45, c * 0.9)
  return buildFilletedSolid(shape, {
    depth: Math.max(0.6, depth - 2 * r),
    radius: r,
    filletSegments: 10,
    neckFillet: Math.max(r, c * 0.4),
    contourSpacing: Math.max(1.2, Math.min(width, height) / 28),
  })
}

export function disposeObject(root: THREE.Object3D) {
  const kids = [...root.children]
  for (const child of kids) {
    child.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.isMesh) {
        mesh.geometry?.dispose()
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        for (const m of mats) {
          if (!m) continue
          const anyM = m as THREE.MeshBasicMaterial
          anyM.map?.dispose()
          m.dispose()
        }
      }
    })
    root.remove(child)
  }
}

const HERO_CAP_T = [0.62, 0.28] as const
const HERO_SOLID_FLAG = 'ahaHeroSolid'

export function isHeroFilletGeometry(geo: THREE.BufferGeometry): boolean {
  return geo.userData?.[HERO_SOLID_FLAG] === true
}

function heroWallRingCount(filletSegs: number): number {
  return 1 + filletSegs + (filletSegs + 1)
}

function heroSolidVertexCount(nPts: number, filletSegs: number, capRings: number): number {
  return heroWallRingCount(filletSegs) * nPts + 2 * (capRings * nPts + 1)
}

/**
 * Filleted pancake with fixed, indexed topology. The same vertex count and
 * connectivity are reused every morph frame; only positions, normals and
 * vertex colors change. Caps use concentric rings + a center fan so the
 * front highlight is not ear-clipped into jumping triangles.
 */
export function buildHeroFilletSolid(
  contour: { x: number; y: number }[],
  opts?: { depth?: number; radius?: number; filletSegments?: number },
): THREE.BufferGeometry {
  const depth = opts?.depth ?? HERO_FILLET.depth
  const radius = opts?.radius ?? HERO_FILLET.radius
  const filletSegs = opts?.filletSegments ?? HERO_FILLET.filletSegments
  const capRings = HERO_CAP_T.length
  const nPts = contour.length
  const nRings = heroWallRingCount(filletSegs)
  const vCount = heroSolidVertexCount(nPts, filletSegs, capRings)

  const pos = new Float32Array(vCount * 3)
  const nrm = new Float32Array(vCount * 3)
  writeHeroFilletAttributes(pos, nrm, contour, depth, radius, filletSegs)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3))
  geo.setIndex(buildHeroFilletIndex(nPts, nRings, capRings))
  geo.computeBoundingBox()
  geo.computeBoundingSphere()
  geo.userData[HERO_SOLID_FLAG] = true
  geo.userData.contourCount = nPts
  geo.userData.filletSegments = filletSegs
  return geo
}

export function updateHeroFilletSolid(
  geo: THREE.BufferGeometry,
  contour: { x: number; y: number }[],
  opts?: { depth?: number; radius?: number; filletSegments?: number },
): boolean {
  if (!isHeroFilletGeometry(geo)) return false
  const depth = opts?.depth ?? HERO_FILLET.depth
  const radius = opts?.radius ?? HERO_FILLET.radius
  const filletSegs = opts?.filletSegments ?? HERO_FILLET.filletSegments
  const capRings = HERO_CAP_T.length
  const nPts = contour.length
  const vCount = heroSolidVertexCount(nPts, filletSegs, capRings)
  const posAttr = geo.attributes.position
  const nrmAttr = geo.attributes.normal
  if (!posAttr || !nrmAttr || posAttr.count !== vCount) return false
  const pos = posAttr.array as Float32Array
  const nrm = nrmAttr.array as Float32Array
  writeHeroFilletAttributes(pos, nrm, contour, depth, radius, filletSegs)
  posAttr.needsUpdate = true
  nrmAttr.needsUpdate = true
  geo.computeBoundingBox()
  geo.computeBoundingSphere()
  return true
}

function writeHeroFilletAttributes(
  pos: Float32Array,
  nrm: Float32Array,
  contour: { x: number; y: number }[],
  depth: number,
  radius: number,
  filletSegs: number,
) {
  const softened = softenNeckCorners(contour)
  const samples = withOutwardNormals(softened)
  for (const s of samples) {
    const len = s.n.length()
    if (len > 1.2) s.n.multiplyScalar(1.2 / len)
  }
  const N = samples.length
  const insetR = localInsetRadii(samples, radius)
  const half = depth / 2
  let ring = 0

  const writeRing = (angle: number, zWall: number, zSign: number) => {
    const ca = Math.cos(angle)
    const sa = Math.sin(angle)
    const base = ring * N
    for (let i = 0; i < N; i++) {
      const s = samples[i]
      const rI = insetR[i]
      const idx = (base + i) * 3
      // XY inset may shrink in tight cups so the cap offset does not fold;
      // Z still uses the global radius so the cap stays planar.
      pos[idx] = s.p.x - s.n.x * rI * (1 - ca)
      pos[idx + 1] = s.p.y - s.n.y * rI * (1 - ca)
      pos[idx + 2] = zWall + zSign * radius * sa
      const nx = s.n.x * radius * ca
      const ny = s.n.y * radius * ca
      const nz = zSign * rI * sa
      const nlen = Math.hypot(nx, ny, nz) || 1
      nrm[idx] = nx / nlen
      nrm[idx + 1] = ny / nlen
      nrm[idx + 2] = nz / nlen
    }
    ring++
  }

  writeRing(Math.PI / 2, -half, -1)
  for (let i = filletSegs - 1; i >= 0; i--) {
    writeRing((i / filletSegs) * (Math.PI / 2), -half, -1)
  }
  for (let i = 0; i <= filletSegs; i++) {
    writeRing((i / filletSegs) * (Math.PI / 2), half, 1)
  }

  const nRings = ring
  const wallCount = nRings * N
  const capStride = HERO_CAP_T.length * N + 1
  writeCapInset(pos, nrm, 0, wallCount, N, -1)
  writeCapInset(pos, nrm, nRings - 1, wallCount + capStride, N, 1)
}

function writeCapInset(
  pos: Float32Array,
  nrm: Float32Array,
  outerRing: number,
  destBase: number,
  N: number,
  zSign: number,
) {
  const outer = outerRing * N
  const z = pos[outer * 3 + 2]
  for (let k = 0; k < HERO_CAP_T.length; k++) {
    const t = HERO_CAP_T[k]
    for (let i = 0; i < N; i++) {
      const src = (outer + i) * 3
      const idx = (destBase + k * N + i) * 3
      pos[idx] = pos[src] * t
      pos[idx + 1] = pos[src + 1] * t
      pos[idx + 2] = z
      nrm[idx] = 0
      nrm[idx + 1] = 0
      nrm[idx + 2] = zSign
    }
  }
  const c = (destBase + HERO_CAP_T.length * N) * 3
  pos[c] = 0
  pos[c + 1] = 0
  pos[c + 2] = z
  nrm[c] = 0
  nrm[c + 1] = 0
  nrm[c + 2] = zSign
}

function buildHeroFilletIndex(N: number, nRings: number, capRings: number): THREE.BufferAttribute {
  const idx: number[] = []
  for (let r = 0; r < nRings - 1; r++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N
      const a = r * N + i
      const b = r * N + j
      const c = (r + 1) * N + i
      const d = (r + 1) * N + j
      idx.push(a, b, d, a, d, c)
    }
  }

  const wallCount = nRings * N
  const capStride = capRings * N + 1

  const connectRings = (aStart: number, bStart: number, flip: boolean) => {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N
      const a = aStart + i
      const b = aStart + j
      const c = bStart + i
      const d = bStart + j
      if (flip) idx.push(a, d, b, a, c, d)
      else idx.push(a, b, d, a, d, c)
    }
  }

  const fan = (ringStart: number, center: number, flip: boolean) => {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N
      if (flip) idx.push(ringStart + i, center, ringStart + j)
      else idx.push(ringStart + i, ringStart + j, center)
    }
  }

  // Bottom cap: winding flipped so faces point -Z.
  let prev = 0
  for (let k = 0; k < capRings; k++) {
    const next = wallCount + k * N
    connectRings(prev, next, true)
    prev = next
  }
  fan(prev, wallCount + capRings * N, true)

  // Top cap: CCW, faces +Z.
  prev = (nRings - 1) * N
  const topBase = wallCount + capStride
  for (let k = 0; k < capRings; k++) {
    const next = topBase + k * N
    connectRings(prev, next, false)
    prev = next
  }
  fan(prev, topBase + capRings * N, false)

  return new THREE.BufferAttribute(new Uint32Array(idx), 1)
}


function localInsetRadii(
  samples: { p: THREE.Vector2; n: THREE.Vector2 }[],
  radius: number,
): number[] {
  const n = samples.length
  const r = new Array<number>(n)
  for (let i = 0; i < n; i++) {
    const prev = samples[(i + n - 1) % n].p
    const curr = samples[i].p
    const next = samples[(i + 1) % n].p
    const len1 = curr.distanceTo(prev)
    const len2 = next.distanceTo(curr)
    if (len1 < 1e-5 || len2 < 1e-5) {
      r[i] = radius
      continue
    }
    const u1x = (curr.x - prev.x) / len1
    const u1y = (curr.y - prev.y) / len1
    const u2x = (next.x - curr.x) / len2
    const u2y = (next.y - curr.y) / len2
    const dot = Math.min(1, Math.max(-1, u1x * u2x + u1y * u2y))
    const turn = Math.acos(dot)
    const rho = turn < 1e-3 ? radius : ((len1 + len2) * 0.5) / turn
    r[i] = Math.min(radius, Math.max(0.55, 0.9 * rho))
  }

  // Shrink insets wherever the full cap offset would reverse an edge.
  // That fold is what makes triangle highlights flicker at socket lips.
  for (let pass = 0; pass < 16; pass++) {
    let changed = false
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const ex = samples[j].p.x - samples[i].p.x
      const ey = samples[j].p.y - samples[i].p.y
      const e2 = ex * ex + ey * ey
      if (e2 < 1e-10) continue
      const vx = samples[j].n.x * r[j] - samples[i].n.x * r[i]
      const vy = samples[j].n.y * r[j] - samples[i].n.y * r[i]
      const denom = vx * ex + vy * ey
      if (denom <= 1e-10) continue
      const sMax = e2 / denom
      if (sMax < 0.999) {
        const s = Math.max(0.08, sMax * 0.9)
        r[i] *= s
        r[j] *= s
        changed = true
      }
    }
    if (!changed) break
  }
  const smoothed = r.slice()
  for (let i = 0; i < n; i++) {
    smoothed[i] = 0.25 * r[(i + n - 1) % n] + 0.5 * r[i] + 0.25 * r[(i + 1) % n]
  }
  for (let i = 0; i < n; i++) r[i] = smoothed[i]
  for (let pass = 0; pass < 8; pass++) {
    let changed = false
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const ex = samples[j].p.x - samples[i].p.x
      const ey = samples[j].p.y - samples[i].p.y
      const e2 = ex * ex + ey * ey
      if (e2 < 1e-10) continue
      const vx = samples[j].n.x * r[j] - samples[i].n.x * r[i]
      const vy = samples[j].n.y * r[j] - samples[i].n.y * r[i]
      const denom = vx * ex + vy * ey
      if (denom <= 1e-10) continue
      const sMax = e2 / denom
      if (sMax < 0.999) {
        const s = Math.max(0.08, sMax * 0.9)
        r[i] *= s
        r[j] *= s
        changed = true
      }
    }
    if (!changed) break
  }
  for (let i = 0; i < n; i++) r[i] = Math.max(0.2, Math.min(radius, r[i] * 0.98))
  return r
}

function softenNeckCorners(contour: { x: number; y: number }[]): THREE.Vector2[] {
  const n = contour.length
  const pts = contour.map((p) => new THREE.Vector2(p.x, p.y))
  const out = pts.map((p) => p.clone())
  const minTurn = (18 * Math.PI) / 180
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      const prev = pts[(i + n - 1) % n]
      const curr = pts[i]
      const next = pts[(i + 1) % n]
      const v1 = curr.clone().sub(prev)
      const v2 = next.clone().sub(curr)
      const len1 = v1.length()
      const len2 = v2.length()
      if (len1 < 1e-5 || len2 < 1e-5) continue
      v1.multiplyScalar(1 / len1)
      v2.multiplyScalar(1 / len2)
      const dot = Math.min(1, Math.max(-1, v1.dot(v2)))
      const turn = Math.acos(dot)
      if (turn < minTurn) continue
      const mid = prev.clone().add(next).multiplyScalar(0.5)
      const t = Math.min(0.45, ((turn - minTurn) / (Math.PI / 2)) * 0.4)
      out[i].copy(curr).lerp(mid, t)
    }
    for (let i = 0; i < n; i++) pts[i].copy(out[i])
  }
  return out
}
