import gsap from 'gsap'
import * as THREE from 'three'
import type { EmotionId, OfficialRoleId } from '../rules/index.ts'
import {
  arrowTube,
  barLine,
  capsule,
  checkShape,
  clayMesh,
  codeGlyphTex,
  contactBlob,
  cube,
  frostedMat,
  curledPage,
  decal,
  frostPlate,
  gearGeometry,
  glassMat,
  candyHeart,
  letterZ,
  paintSolid,
  paletteShape,
  plate,
  questionSolid,
  softMat,
  sparkTicks,
} from './rolePropKit.ts'
import { clayMaterial } from './filletedSolid.ts'

const WHITE: [string, string, string] = ['#FFFFFF', '#F7F9FC', '#E4EAF4']
const DARK: [string, string, string] = ['#3A4154', '#2A3144', '#1A1F2C']
const BLUE_CUBE: [string, string, string] = ['#8BB8F5', '#5B9CF0', '#3E7AD4']
const SIDE_CUBE: [string, string, string] = ['#C9DBF8', '#A8C4F0', '#8AA8DC']

/**
 * Off-body 3D accessories for the main hero, rebuilt from the nine official
 * function-role stills. Role props and emotion accents are separate groups
 * so they can tween independently.
 */
export function createRolePropGroup(
  officialRole: OfficialRoleId | 'default',
  side: number,
  opts?: { showProp?: boolean },
): THREE.Group {
  const group = new THREE.Group()
  group.name = `prop-role-${officialRole}`
  const showProp = opts?.showProp ?? officialRole !== 'default'
  if (!showProp || officialRole === 'default') return group

  switch (officialRole) {
    case 'coding':
      group.add(codingProps(side))
      break
    case 'support':
      group.add(supportProps(side))
      break
    case 'workflow':
      group.add(workflowProps(side))
      break
    case 'writing':
      group.add(writingProps(side))
      break
    case 'planning':
      group.add(planningProps(side))
      break
    case 'design':
      group.add(designProps(side))
      break
    case 'analytics':
      group.add(analyticsProps(side))
      break
    case 'research':
      group.add(researchProps(side))
      break
    case 'teach':
      group.add(teachProps(side))
      break
  }
  return group
}

export function createEmotionPropGroup(
  emotion: EmotionId | 'custom',
  side: number,
): THREE.Group {
  const group = new THREE.Group()
  group.name = `prop-emotion-${emotion}`
  if (emotion === 'discover') group.add(emojiBulb(side))
  if (emotion === 'inspire') group.add(thoughtBubbles(side))
  if (emotion === 'done') {
    const ticks = sparkTicks(side, 2, '#FFD84A')
    ticks.position.set(side * 0.42, side * 0.6, side * 0.16)
    ticks.scale.setScalar(0.9)
    group.add(ticks)
    group.add(doneCheck(side))
    clayFireworks(side).children.slice().forEach((burst) => group.add(burst))
  }
  if (emotion === 'rest') {
    group.add(sleepNightcap(side))
    group.add(sleepZzz(side))
  }
  if (emotion === 'think') group.add(questionMark(side))
  if (emotion === 'like') group.add(floatingHearts(side))
  if (emotion === 'review') group.add(reviewClipboard(side))
  return group
}

/* -------------------- 编程 -------------------- */

function codingProps(side: number): THREE.Group {
  const g = new THREE.Group()
  g.add(codeWindow(side))
  g.add(keyboard(side))
  g.add(codeCubes(side))
  return g
}

function codeWindow(side: number): THREE.Group {
  const g = new THREE.Group()
  const w = side * 0.5
  const h = side * 0.44
  const card = frostPlate(w, h, side * 0.028, side * 0.07)
  g.add(card)

  const dots = [
    { c: '#FF7A7A', x: -w * 0.34 },
    { c: '#FFD24A', x: -w * 0.24 },
    { c: '#5EE0A0', x: -w * 0.14 },
  ]
  dots.forEach((d) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(side * 0.016, 12, 10), softMat(d.c))
    m.position.set(d.x, h * 0.32, side * 0.03)
    g.add(m)
  })

  const glyph = decal(w * 0.46, h * 0.32, codeGlyphTex('#4C86E8', 256), side * 0.03)
  glyph.position.set(0, h * 0.06, side * 0.03)
  g.add(glyph)

  const lineW = [0.5, 0.38]
  lineW.forEach((lw, i) => {
    const line = barLine(w * lw, h * 0.045, side * 0.012, i === 0 ? '#9BB8E8' : '#C5D4EE')
    line.position.set(-w * (0.5 - lw) * 0.25, -h * 0.18 - i * h * 0.1, side * 0.028)
    g.add(line)
  })

  const blob = contactBlob(w * 0.9, side * 0.22, 0.1)
  blob.position.set(0, -h * 0.55, 0)
  g.add(blob)

  g.position.set(-side * 0.7, side * 0.16, side * 0.2)
  g.rotation.set(-0.08, 0.38, -0.08)
  return g
}

function keyboard(side: number): THREE.Group {
  const g = new THREE.Group()
  const w = side * 0.62
  const h = side * 0.28
  const base = plate(w, h, side * 0.04, side * 0.06, WHITE)
  g.add(base)

  const rows = [11, 11, 10, 5]
  const keyW = w * 0.062
  const keyH = h * 0.14
  const gapX = w * 0.012
  const gapY = h * 0.04
  const startY = h * 0.28
  rows.forEach((count, r) => {
    const isSpace = r === 3
    const rowW = isSpace ? keyW * 4.2 : count * keyW + (count - 1) * gapX
    for (let i = 0; i < (isSpace ? 1 : count); i++) {
      const kw = isSpace ? keyW * 4.2 : keyW
      const key = plate(kw, keyH, side * 0.016, side * 0.012, ['#FFFFFF', '#EEF3FA', '#D5DEEC'])
      key.position.set(
        -rowW / 2 + (isSpace ? kw / 2 : i * (keyW + gapX) + keyW / 2),
        startY - r * (keyH + gapY),
        side * 0.028,
      )
      g.add(key)
    }
  })

  const blob = contactBlob(w * 1.05, h * 0.9, 0.11)
  blob.position.set(0, 0, -side * 0.02)
  g.add(blob)

  g.position.set(-side * 0.02, -side * 0.42, side * 0.36)
  g.rotation.set(-1.15, 0.08, 0.04)
  return g
}

function codeCubes(side: number): THREE.Group {
  const g = new THREE.Group()
  const mid = cube(side * 0.26, BLUE_CUBE, side * 0.05)
  g.add(mid)
  const glyph = decal(side * 0.2, side * 0.2, codeGlyphTex('#F4F8FF', 256), side * 0.14)
  g.add(glyph)

  const top = cube(side * 0.16, WHITE, side * 0.04)
  top.position.set(side * 0.02, side * 0.22, -side * 0.02)
  top.rotation.y = 0.12
  g.add(top)

  const sideC = cube(side * 0.15, SIDE_CUBE, side * 0.036)
  sideC.position.set(side * 0.22, -side * 0.04, -side * 0.02)
  sideC.rotation.y = -0.2
  g.add(sideC)

  const blob = contactBlob(side * 0.42, side * 0.28, 0.1)
  blob.position.set(side * 0.08, -side * 0.16, 0)
  g.add(blob)

  g.position.set(side * 0.68, -side * 0.08, side * 0.16)
  g.rotation.set(0.08, -0.32, 0.06)
  return g
}

/* -------------------- 沟通 -------------------- */

function supportProps(side: number): THREE.Group {
  const g = new THREE.Group()
  g.add(headset(side))
  g.add(speechBubbles(side))
  return g
}

function headset(side: number): THREE.Group {
  const g = new THREE.Group()
  // Arc over the top tab, sitting slightly in front of the crown.
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-side * 0.58, side * 0.14, side * 0.08),
    new THREE.Vector3(-side * 0.42, side * 0.78, side * 0.16),
    new THREE.Vector3(side * 0.42, side * 0.78, side * 0.16),
    new THREE.Vector3(side * 0.58, side * 0.14, side * 0.08),
  )
  const band = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 48, side * 0.028, 10, false),
    clayMaterial(),
  )
  paintSolid(band.geometry, '#3A455C', '#2A3348', '#1A2030', side)
  g.add(band)

  const cups = [-1, 1].map((dir) => {
    const wrap = new THREE.Group()
    const cup = clayMesh(
      roundedCyl(side * 0.09, side * 0.07),
      '#FFFFFF',
      '#F4F7FB',
      '#D5DEEC',
      side * 0.18,
    )
    cup.rotation.z = Math.PI / 2
    wrap.add(cup)
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(side * 0.075, side * 0.01, 10, 24),
      softMat('#5EE8F0'),
    )
    ring.rotation.y = Math.PI / 2
    wrap.add(ring)
    wrap.position.set(dir * side * 0.58, side * 0.14, side * 0.08)
    wrap.rotation.y = dir * 0.15
    g.add(wrap)
    return wrap
  })
  void cups

  // Boom mic into the right notch.
  const boom = new THREE.CubicBezierCurve3(
    new THREE.Vector3(side * 0.58, side * 0.14, side * 0.1),
    new THREE.Vector3(side * 0.66, side * 0.02, side * 0.18),
    new THREE.Vector3(side * 0.52, -side * 0.04, side * 0.22),
    new THREE.Vector3(side * 0.4, -side * 0.06, side * 0.2),
  )
  const arm = new THREE.Mesh(
    new THREE.TubeGeometry(boom, 24, side * 0.012, 8, false),
    softMat('#2A3348'),
  )
  g.add(arm)
  const mic = clayMesh(
    new THREE.CapsuleGeometry(side * 0.022, side * 0.04, 6, 12),
    '#3A455C',
    '#2A3348',
    '#1A2030',
    side * 0.08,
  )
  mic.position.copy(boom.getPoint(1))
  mic.rotation.z = 0.9
  g.add(mic)
  return g
}

function roundedCyl(r: number, h: number): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(r, r, h, 24)
}

function speechBubbles(side: number): THREE.Group {
  const g = new THREE.Group()
  const big = frostPlate(side * 0.36, side * 0.26, side * 0.03, side * 0.08, '#FFFFFF')
  barLine(side * 0.18, side * 0.03, side * 0.01, '#C5D4EE').position.set(0, side * 0.04, side * 0.024)
  const b1 = barLine(side * 0.18, side * 0.028, side * 0.01, '#C5D4EE')
  b1.position.set(0, side * 0.04, side * 0.024)
  const b2 = barLine(side * 0.14, side * 0.028, side * 0.01, '#D5E0F2')
  b2.position.set(-side * 0.02, -side * 0.04, side * 0.024)
  const bigG = new THREE.Group()
  bigG.add(big, b1, b2)
  bigG.position.set(side * 0.72, side * 0.38, side * 0.2)
  bigG.rotation.set(-0.06, -0.28, 0.08)
  g.add(bigG)

  const small = plate(side * 0.24, side * 0.18, side * 0.028, side * 0.07, ['#E8F8FF', '#8FDBF0', '#5EC8E0'])
  const dots = new THREE.Group()
  ;[-1, 0, 1].forEach((i) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(side * 0.016, 10, 8), softMat('#FFFFFF'))
    d.position.set(i * side * 0.045, 0, side * 0.024)
    dots.add(d)
  })
  const smG = new THREE.Group()
  smG.add(small, dots)
  smG.position.set(side * 0.78, side * 0.1, side * 0.16)
  smG.rotation.set(0.04, -0.22, -0.06)
  g.add(smG)
  return g
}

/* -------------------- 流程 -------------------- */

function workflowProps(side: number): THREE.Group {
  const g = new THREE.Group()
  g.add(gearPair(side))
  g.add(flowSteps(side))
  return g
}

function gearPair(side: number): THREE.Group {
  const g = new THREE.Group()
  const front = clayMesh(
    gearGeometry(10, side * 0.24, side * 0.17, side * 0.065, side * 0.08),
    '#E8ECFB',
    '#C5CEF4',
    '#9AA6E0',
    side * 0.48,
  )
  front.position.set(side * 0.1, -side * 0.04, side * 0.1)
  front.rotation.set(0.22, 0.4, 0.1)
  g.add(front)

  const back = clayMesh(
    gearGeometry(8, side * 0.17, side * 0.12, side * 0.05, side * 0.06),
    '#F2F0FC',
    '#D8D0F4',
    '#B8AEE8',
    side * 0.34,
  )
  back.position.set(-side * 0.34, side * 0.2, -side * 0.02)
  back.rotation.set(0.18, 0.55, -0.25)
  g.add(back)

  g.position.set(-side * 0.66, side * 0.46, side * 0.14)
  return g
}

function flowSteps(side: number): THREE.Group {
  const g = new THREE.Group()
  const tiles: { color: [string, string, string]; y: number; x: number; kind: 'list' | 'bars' | 'check' }[] = [
    { color: WHITE, x: 0, y: -side * 0.16, kind: 'list' },
    { color: ['#E8F8FF', '#8FDBF0', '#5EC8E0'], x: side * 0.2, y: 0.02 * side, kind: 'bars' },
    { color: ['#E4FFE8', '#7BE08A', '#3CC85A'], x: side * 0.4, y: side * 0.22, kind: 'check' },
  ]
  const size = side * 0.2
  const positions: THREE.Vector3[] = []
  tiles.forEach((t) => {
    const tile = plate(size, size, side * 0.036, side * 0.05, t.color)
    if (t.kind === 'list') {
      ;[0.18, 0, -0.16].forEach((yy, i) => {
        const line = barLine(size * (0.55 - i * 0.08), size * 0.08, side * 0.01, '#C5D4EE')
        line.position.set(0, size * yy, side * 0.028)
        tile.add(line)
      })
    } else if (t.kind === 'bars') {
      ;[-0.22, 0, 0.22].forEach((xx, i) => {
        const bh = size * (0.28 + i * 0.16)
        const bar = barLine(size * 0.16, bh, side * 0.012, '#F4FBFF')
        bar.position.set(size * xx, -size * 0.08 + bh / 2, side * 0.028)
        tile.add(bar)
      })
    } else {
      const ck = checkShape(size * 0.42, side * 0.02, '#F4FFF6')
      ck.position.set(0, 0, side * 0.03)
      tile.add(ck)
    }
    const wrap = new THREE.Group()
    wrap.add(tile)
    wrap.position.set(t.x, t.y, 0)
    wrap.rotation.set(-0.05, -0.28, 0.06)
    g.add(wrap)
    positions.push(new THREE.Vector3(t.x, t.y, 0))
  })

  for (let i = 0; i < 2; i++) {
    const a = positions[i].clone().add(new THREE.Vector3(size * 0.2, size * 0.12, side * 0.02))
    const c = positions[i + 1].clone().add(new THREE.Vector3(-size * 0.2, -size * 0.08, side * 0.02))
    const mid = a.clone().lerp(c, 0.5).add(new THREE.Vector3(side * 0.02, side * 0.12, 0))
    g.add(arrowTube(a, mid, c, side * 0.012, '#7B8CFF'))
  }

  const sparks = sparkTicks(side, 2, '#FFD84A')
  sparks.position.set(side * 0.52, side * 0.4, side * 0.08)
  g.add(sparks)

  g.position.set(side * 0.55, side * 0.02, side * 0.16)
  return g
}

/* -------------------- 写作 -------------------- */

function writingProps(side: number): THREE.Group {
  const g = new THREE.Group()

  const pageG = new THREE.Group()
  const page = new THREE.Mesh(curledPage(side * 0.42, side * 0.5, 0.32), clayMaterial())
  paintSolid(page.geometry, '#FFFFFF', '#F7F9FC', '#E0E6F0', side * 0.5)
  pageG.add(page)
  ;[-0.14, -0.02, 0.1, 0.2].forEach((yy, i) => {
    const line = barLine(side * (0.24 - (i === 3 ? 0.08 : 0)), side * 0.014, side * 0.006, '#C9D5EA')
    line.position.set(-side * 0.02, yy * side, side * 0.02)
    pageG.add(line)
  })
  pageG.position.set(side * 0.55, -side * 0.16, side * 0.3)
  pageG.rotation.set(-0.22, -0.3, 0.1)
  g.add(pageG)

  const notes = [0, 1].map((i) => {
    const n = plate(side * 0.22, side * 0.17, side * 0.022, side * 0.04, WHITE)
    const l1 = barLine(side * 0.12, side * 0.012, side * 0.006, '#D5E0F2')
    l1.position.set(0, side * 0.02, side * 0.018)
    n.add(l1)
    const l2 = barLine(side * 0.08, side * 0.01, side * 0.006, '#E4EAF4')
    l2.position.set(-side * 0.02, -side * 0.03, side * 0.018)
    n.add(l2)
    n.position.set(-side * 0.52 + i * side * 0.16, -side * 0.36 - i * side * 0.06, side * 0.22 + i * side * 0.04)
    n.rotation.set(-0.25, 0.25 - i * 0.2, (i === 0 ? -1 : 1) * 0.18)
    g.add(n)
    return n
  })
  void notes

  const pen = fountainPen(side)
  pen.position.set(side * 0.62, side * 0.16, side * 0.36)
  pen.rotation.set(0.2, 0.12, -0.9)
  g.add(pen)

  const sparks = sparkTicks(side, 2, '#FFD84A')
  sparks.position.set(side * 0.76, side * 0.34, side * 0.34)
  g.add(sparks)
  return g
}

function fountainPen(side: number): THREE.Group {
  const g = new THREE.Group()
  const len = side * 0.58
  const r = side * 0.024
  const body = capsule(r, len * 0.72, DARK)
  body.rotation.z = Math.PI / 2
  g.add(body)
  const grip = clayMesh(
    new THREE.CylinderGeometry(r * 1.08, r * 0.85, len * 0.12, 16),
    '#5A6478',
    '#3E475C',
    '#2C3344',
    r * 4,
  )
  grip.rotation.z = Math.PI / 2
  grip.position.x = len * 0.28
  g.add(grip)

  const nib = clayMesh(
    new THREE.ConeGeometry(r * 0.7, len * 0.16, 8),
    '#E8EEF6',
    '#C5CDD8',
    '#9AA3B0',
    len * 0.2,
  )
  nib.rotation.z = -Math.PI / 2
  nib.position.x = len * 0.46
  g.add(nib)

  // Ink starts AT the nib tip.
  const tip = new THREE.Vector3(len * 0.54, 0, 0)
  const curve = new THREE.CubicBezierCurve3(
    tip.clone(),
    tip.clone().add(new THREE.Vector3(side * 0.06, -side * 0.08, 0)),
    tip.clone().add(new THREE.Vector3(side * 0.14, -side * 0.16, 0)),
    tip.clone().add(new THREE.Vector3(side * 0.22, -side * 0.08, 0)),
  )
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, side * 0.008, 8, false), softMat('#2F6FE0')))
  return g
}

/* -------------------- 规划 -------------------- */

function planningProps(side: number): THREE.Group {
  const g = new THREE.Group()
  const w = side * 0.46
  const h = side * 0.58
  const panel = frostPlate(w, h, side * 0.03, side * 0.07)
  g.add(panel)

  const rail = barLine(side * 0.012, h * 0.72, side * 0.008, '#C5D4EE')
  rail.position.set(-w * 0.32, 0, side * 0.024)
  g.add(rail)

  const rows: { y: number; kind: 'done' | 'progress' | 'todo'; bg: [string, string, string] }[] = [
    { y: h * 0.22, kind: 'done', bg: WHITE },
    { y: 0, kind: 'progress', bg: ['#E8F0FF', '#8BB0F5', '#5B8CFF'] },
    { y: -h * 0.22, kind: 'todo', bg: WHITE },
  ]
  rows.forEach((row) => {
    const card = plate(w * 0.7, h * 0.2, side * 0.016, side * 0.04, row.bg)
    card.position.set(w * 0.06, row.y, side * 0.028)
    g.add(card)
    const nodeR = side * 0.028
    if (row.kind === 'done') {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(nodeR, 16), softMat('#5B9CF0'))
      disc.position.set(-w * 0.32, row.y, side * 0.032)
      g.add(disc)
      const ck = checkShape(side * 0.04, side * 0.006, '#FFFFFF')
      ck.position.set(-w * 0.32, row.y, side * 0.036)
      g.add(ck)
    } else if (row.kind === 'progress') {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(nodeR, 16), softMat('#4C7CFF'))
      disc.position.set(-w * 0.32, row.y, side * 0.032)
      g.add(disc)
      const inner = new THREE.Mesh(new THREE.CircleGeometry(nodeR * 0.4, 12), softMat('#FFFFFF'))
      inner.position.set(-w * 0.32, row.y, side * 0.036)
      g.add(inner)
    } else {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(nodeR * 0.55, nodeR, 16),
        softMat('#C5D4EE'),
      )
      ring.position.set(-w * 0.32, row.y, side * 0.032)
      g.add(ring)
    }
    const l1 = barLine(w * 0.36, h * 0.028, side * 0.006, row.kind === 'progress' ? '#F4F8FF' : '#D5E0F2')
    l1.position.set(w * 0.1, row.y + h * 0.03, side * 0.04)
    g.add(l1)
    const l2 = barLine(w * 0.24, h * 0.022, side * 0.006, row.kind === 'progress' ? '#E0EAFF' : '#E4EAF4')
    l2.position.set(w * 0.04, row.y - h * 0.03, side * 0.04)
    g.add(l2)
  })

  g.position.set(side * 0.72, side * 0.06, side * 0.18)
  g.rotation.set(-0.04, -0.32, 0.04)
  return g
}

/* -------------------- 设计 -------------------- */

function designProps(side: number): THREE.Group {
  const g = new THREE.Group()

  const swA = plate(side * 0.22, side * 0.3, side * 0.024, side * 0.04, ['#FFF6C4', '#FFE56A', '#FFD024'])
  const y1 = barLine(side * 0.16, side * 0.1, side * 0.008, '#FFF8D0')
  y1.position.set(0, side * 0.06, side * 0.02)
  swA.add(y1)
  const y2 = barLine(side * 0.16, side * 0.1, side * 0.008, '#F0C84A')
  y2.position.set(0, -side * 0.06, side * 0.02)
  swA.add(y2)
  swA.position.set(-side * 0.68, side * 0.06, side * 0.14)
  swA.rotation.set(-0.06, 0.35, -0.1)
  g.add(swA)

  const swB = plate(side * 0.22, side * 0.3, side * 0.024, side * 0.04, ['#E8F4FF', '#8BB8F5', '#4C86E8'])
  const b1 = barLine(side * 0.16, side * 0.1, side * 0.008, '#C5DEFF')
  b1.position.set(0, side * 0.06, side * 0.02)
  swB.add(b1)
  const b2 = barLine(side * 0.16, side * 0.1, side * 0.008, '#5B9CF0')
  b2.position.set(0, -side * 0.06, side * 0.02)
  swB.add(b2)
  swB.position.set(-side * 0.58, -side * 0.08, side * 0.2)
  swB.rotation.set(0.04, 0.28, 0.08)
  g.add(swB)

  const marker = designMarker(side)
  marker.position.set(side * 0.58, side * 0.22, side * 0.22)
  marker.rotation.set(0.25, 0.1, -1.05)
  g.add(marker)

  const pal = clayMesh(
    paletteShape(side * 0.32, side * 0.24, side * 0.03),
    '#FFFFFF',
    '#F4F6FA',
    '#E0E4EE',
    side * 0.32,
  )
  const wells: { c: string; x: number; y: number }[] = [
    { c: '#FFD024', x: -0.06, y: 0.04 },
    { c: '#4C86E8', x: 0.04, y: 0.03 },
    { c: '#E85AA8', x: -0.01, y: -0.05 },
  ]
  wells.forEach((w) => {
    const well = new THREE.Mesh(new THREE.SphereGeometry(side * 0.032, 12, 10), softMat(w.c))
    well.scale.z = 0.45
    well.position.set(side * w.x, side * w.y, side * 0.024)
    pal.add(well)
  })
  pal.position.set(side * 0.62, -side * 0.28, side * 0.16)
  pal.rotation.set(-0.7, -0.1, 0.2)
  g.add(pal)
  return g
}

function designMarker(side: number): THREE.Group {
  const g = new THREE.Group()
  const len = side * 0.5
  const r = side * 0.026
  const body = capsule(r, len * 0.65, DARK)
  body.rotation.z = Math.PI / 2
  g.add(body)
  const tip = clayMesh(
    new THREE.ConeGeometry(r * 0.85, len * 0.14, 12),
    '#E8EEF6',
    '#C5CDD8',
    '#9AA3B0',
    len * 0.16,
  )
  tip.rotation.z = -Math.PI / 2
  tip.position.x = len * 0.4
  g.add(tip)
  const nib = new THREE.Mesh(new THREE.SphereGeometry(r * 0.45, 10, 8), softMat('#4C86E8'))
  nib.position.x = len * 0.48
  g.add(nib)

  // Tight cursive swoosh that starts AT the nib.
  const tipPt = new THREE.Vector3(len * 0.5, 0, 0)
  const curve = new THREE.CubicBezierCurve3(
    tipPt.clone(),
    tipPt.clone().add(new THREE.Vector3(side * 0.04, -side * 0.08, 0)),
    tipPt.clone().add(new THREE.Vector3(side * 0.12, -side * 0.01, 0)),
    tipPt.clone().add(new THREE.Vector3(side * 0.1, side * 0.07, 0)),
  )
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, side * 0.011, 8, false), softMat('#3DA8E8')))
  return g
}

/* -------------------- 分析 -------------------- */

function analyticsProps(side: number): THREE.Group {
  const root = new THREE.Group()
  const w = side * 0.52
  const h = side * 0.38
  const card = plate(w, h, side * 0.03, side * 0.07, ['#FFFFFF', '#F4F8FF', '#D8E4F4'])
  const pts = [
    new THREE.Vector3(-w * 0.32, -h * 0.16, side * 0.03),
    new THREE.Vector3(-w * 0.08, h * 0.02, side * 0.03),
    new THREE.Vector3(w * 0.08, -h * 0.06, side * 0.03),
    new THREE.Vector3(w * 0.28, h * 0.16, side * 0.03),
  ]
  const chart = new THREE.Group()
  chart.add(card)
  chart.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, side * 0.012, 8, false), softMat('#7B6CFF')))
  const end = new THREE.Mesh(new THREE.SphereGeometry(side * 0.024, 12, 10), softMat('#7B6CFF'))
  end.position.copy(pts[3])
  chart.add(end)
  const sparks = sparkTicks(side, 2, '#FFD84A')
  sparks.position.set(w * 0.28, h * 0.28, side * 0.04)
  chart.add(sparks)
  chart.position.set(side * 0.62, side * 0.34, side * 0.22)
  chart.rotation.set(-0.08, -0.32, 0.06)
  root.add(chart)

  const bars = new THREE.Group()
  const heights = [0.2, 0.32, 0.46]
  const colors: [string, string, string][] = [
    ['#C5F0FF', '#8ED8F5', '#5EC8E0'],
    ['#8BB8F5', '#5B9CF0', '#3E7AD4'],
    ['#C5C0F8', '#9B8CFF', '#7B6CFF'],
  ]
  heights.forEach((ht, i) => {
    const bar = plate(side * 0.13, side * ht, side * 0.13, side * 0.04, colors[i])
    bar.position.set(i * side * 0.16, (side * ht) / 2, 0)
    bars.add(bar)
  })
  const blob = contactBlob(side * 0.5, side * 0.28, 0.1)
  blob.position.set(side * 0.16, 0, 0)
  bars.add(blob)
  bars.position.set(side * 0.42, -side * 0.4, side * 0.42)
  bars.rotation.y = -0.15
  root.add(bars)
  return root
}

/* -------------------- 调研 -------------------- */

function researchProps(side: number): THREE.Group {
  const g = new THREE.Group()
  g.add(magnifier(side))
  g.add(docCards(side))
  return g
}

function magnifier(side: number): THREE.Group {
  const g = new THREE.Group()
  const r = side * 0.16
  const rim = clayMesh(
    new THREE.TorusGeometry(r, side * 0.022, 12, 32),
    '#E8F4FF',
    '#C5D8F0',
    '#9AB4D4',
    r * 2,
  )
  g.add(rim)
  const lens = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 32), glassMat('#D8EEFF', 0.62))
  g.add(lens)
  const handle = clayMesh(
    new THREE.CapsuleGeometry(side * 0.022, side * 0.2, 6, 12),
    '#3A4154',
    '#2A3144',
    '#1A1F2C',
    side * 0.24,
  )
  handle.position.set(r * 0.85, -r * 0.85, 0)
  handle.rotation.z = -0.8
  g.add(handle)
  g.position.set(side * 0.58, side * 0.42, side * 0.2)
  g.rotation.set(0.15, -0.35, 0.2)
  return g
}

function docCards(side: number): THREE.Group {
  const g = new THREE.Group()
  for (let i = 0; i < 3; i++) {
    const card = frostPlate(side * 0.34, side * 0.26, side * 0.022, side * 0.05)
    if (i === 0) {
      const av = new THREE.Mesh(new THREE.CircleGeometry(side * 0.04, 16), softMat('#5B9CF0'))
      av.position.set(-side * 0.08, side * 0.04, side * 0.02)
      card.add(av)
      const l1 = barLine(side * 0.14, side * 0.016, side * 0.006, '#C5D4EE')
      l1.position.set(side * 0.06, side * 0.06, side * 0.02)
      card.add(l1)
      const l2 = barLine(side * 0.2, side * 0.014, side * 0.006, '#D5E0F2')
      l2.position.set(0, -side * 0.06, side * 0.02)
      card.add(l2)
    } else {
      const l1 = barLine(side * 0.18, side * 0.014, side * 0.006, '#D5E0F2')
      l1.position.set(0, side * 0.04, side * 0.016)
      card.add(l1)
      const l2 = barLine(side * 0.14, side * 0.014, side * 0.006, '#E0E8F4')
      l2.position.set(-side * 0.02, -side * 0.04, side * 0.016)
      card.add(l2)
    }
    card.position.set(i * side * 0.12, -i * side * 0.04, -i * side * 0.06)
    card.rotation.set(-0.08, -0.28 + i * 0.08, 0.04)
    g.add(card)
  }
  const sparks = sparkTicks(side, 2, '#FFD84A')
  sparks.position.set(-side * 0.06, side * 0.2, side * 0.06)
  g.add(sparks)
  g.position.set(side * 0.55, -side * 0.16, side * 0.18)
  return g
}

/* -------------------- 讲解 -------------------- */

function teachProps(side: number): THREE.Group {
  const g = new THREE.Group()
  g.add(openBook(side))
  g.add(pointerStick(side))
  g.add(shapeCard(side))
  return g
}

function openBook(side: number): THREE.Group {
  const g = new THREE.Group()
  const cover = plate(side * 0.44, side * 0.3, side * 0.03, side * 0.04, ['#8BB8F5', '#4C86E8', '#3A6AE8'])
  cover.rotation.x = -1.05
  g.add(cover)
  const pageL = plate(side * 0.2, side * 0.28, side * 0.012, side * 0.03, WHITE)
  pageL.position.set(-side * 0.1, side * 0.02, side * 0.03)
  pageL.rotation.set(-1.05, 0.18, 0.04)
  g.add(pageL)
  const pageR = plate(side * 0.2, side * 0.28, side * 0.012, side * 0.03, WHITE)
  pageR.position.set(side * 0.1, side * 0.02, side * 0.03)
  pageR.rotation.set(-1.05, -0.18, -0.04)
  g.add(pageR)
  ;[-1, 1].forEach((dir) => {
    ;[-0.06, 0, 0.06].forEach((yy) => {
      const line = barLine(side * 0.12, side * 0.01, side * 0.004, '#D5E0F2')
      line.position.set(dir * side * 0.1, side * (0.02 + yy), side * 0.05)
      line.rotation.set(-1.05, -dir * 0.18, -dir * 0.04)
      g.add(line)
    })
  })
  const blob = contactBlob(side * 0.5, side * 0.28, 0.1)
  blob.position.set(0, -side * 0.02, 0)
  g.add(blob)
  g.position.set(-side * 0.52, -side * 0.34, side * 0.16)
  return g
}

function pointerStick(side: number): THREE.Group {
  const g = new THREE.Group()
  const stick = clayMesh(
    new THREE.CapsuleGeometry(side * 0.018, side * 0.36, 6, 12),
    '#3A4154',
    '#2A3144',
    '#1A1F2C',
    side * 0.4,
  )
  g.add(stick)
  const tip = new THREE.Mesh(new THREE.SphereGeometry(side * 0.028, 12, 10), softMat('#8BB8F5'))
  tip.position.y = side * 0.22
  g.add(tip)
  const sparks = sparkTicks(side, 2, '#FFD84A')
  sparks.position.set(side * 0.08, side * 0.24, 0)
  g.add(sparks)
  g.position.set(side * 0.58, side * 0.02, side * 0.2)
  g.rotation.set(0.3, 0, -0.5)
  return g
}

function shapeCard(side: number): THREE.Group {
  const g = new THREE.Group()
  const card = frostPlate(side * 0.46, side * 0.32, side * 0.026, side * 0.06)
  g.add(card)
  const circ = new THREE.Mesh(new THREE.CircleGeometry(side * 0.045, 20), softMat('#4C86E8'))
  circ.position.set(-side * 0.13, side * 0.05, side * 0.022)
  g.add(circ)
  const tri = new THREE.Mesh(new THREE.CircleGeometry(side * 0.05, 3), softMat('#FFD024'))
  tri.position.set(0, side * 0.04, side * 0.022)
  tri.rotation.z = Math.PI / 2
  g.add(tri)
  const sq = plate(side * 0.08, side * 0.08, side * 0.01, side * 0.016, ['#E0D8FF', '#B4A8F5', '#8B7CE8'])
  sq.position.set(side * 0.13, side * 0.05, side * 0.022)
  g.add(sq)
  const l1 = barLine(side * 0.28, side * 0.016, side * 0.006, '#D5E0F2')
  l1.position.set(0, -side * 0.08, side * 0.022)
  g.add(l1)
  g.position.set(side * 0.62, side * 0.42, side * 0.16)
  g.rotation.set(-0.06, -0.28, 0.08)
  return g
}

/* -------------------- Emotion accents -------------------- */

let discoverBulbTex: THREE.Texture | null = null

function getDiscoverBulbTexture(): THREE.Texture {
  if (discoverBulbTex) return discoverBulbTex
  const tex = new THREE.TextureLoader().load('/props/discover-bulb.png')
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  discoverBulbTex = tex
  return tex
}

/**
 * Official 发现 accessory: the reference emoji, billboarded as a slightly
 * tilted transparent plane with a soft contact shadow and a warm glow.
 */
function emojiBulb(side: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'discover-bulb'
  const h = side * 0.4
  const w = h * (120 / 113)
  const mat = new THREE.MeshBasicMaterial({
    map: getDiscoverBulbTexture(),
    transparent: true,
    depthWrite: false,
    alphaTest: 0.04,
  })
  const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
  card.renderOrder = 2
  g.add(card)
  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(w * 0.3, 28),
    new THREE.MeshBasicMaterial({
      color: '#FFE56A',
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  glow.position.set(0, h * 0.06, -0.5)
  glow.renderOrder = 1
  g.add(glow)
  const shadow = contactBlob(w * 0.55, w * 0.32, 0.16)
  shadow.position.set(0, -h * 0.5, 0)
  g.add(shadow)
  g.position.set(side * 0.54, side * 0.6, side * 0.22)
  g.rotation.set(0.1, -0.2, 0.08)
  return g
}

type BubbleSpec = {
  r: number
  x: number
  y: number
  z: number
  rise: number
  drift: number
  delay: number
  dur: number
}

const BUBBLE_SPECS: BubbleSpec[] = [
  { r: 0.032, x: 0.36, y: 0.4, z: 0.18, rise: 0.26, drift: 0.05, delay: 0, dur: 1.55 },
  { r: 0.048, x: 0.44, y: 0.48, z: 0.2, rise: 0.3, drift: 0.08, delay: 0.28, dur: 1.7 },
  { r: 0.07, x: 0.52, y: 0.58, z: 0.16, rise: 0.28, drift: 0.1, delay: 0.55, dur: 1.85 },
  { r: 0.04, x: 0.4, y: 0.54, z: 0.24, rise: 0.24, drift: 0.04, delay: 0.85, dur: 1.6 },
  { r: 0.056, x: 0.58, y: 0.46, z: 0.14, rise: 0.32, drift: 0.07, delay: 1.15, dur: 1.75 },
]

/** Soft clay thought bubbles that rise and pop near the head (灵感 · 冒泡泡). */
function thoughtBubbles(side: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'thought-bubbles'
  BUBBLE_SPECS.forEach((spec, i) => {
    const bubble = clayBubble(side * spec.r)
    bubble.name = `bubble-${i}`
    bubble.position.set(side * spec.x, side * spec.y, side * spec.z)
    bubble.userData.spec = spec
    g.add(bubble)
  })
  return g
}

function clayBubble(radius: number): THREE.Group {
  const g = new THREE.Group()
  const mat = frostedMat('#F7FBFF')
  mat.transparent = true
  mat.opacity = 0.92
  mat.roughness = 0.28
  mat.clearcoat = 0.35
  mat.clearcoatRoughness = 0.3
  mat.depthWrite = false
  const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 28, 20), mat)
  g.add(ball)
  const hl = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.28, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.7, depthWrite: false }),
  )
  hl.position.set(-radius * 0.32, radius * 0.34, radius * 0.55)
  g.add(hl)
  const shadow = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.92, 20, 14, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
    new THREE.MeshBasicMaterial({
      color: '#9AB4DC',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = 0.4
  shadow.position.y = -radius * 0.15
  g.add(shadow)
  return g
}

/**
 * Loop the 灵感 bubbles: rise, pop, fade, repeat. Reduced-motion keeps a
 * static trail of three bubbles (no loop).
 */
export function playEmotionAccentMotion(
  group: THREE.Group,
  reduced: boolean,
): gsap.core.Timeline | null {
  const bursts = group.children.filter((c) => c.name.startsWith('burst-'))
  const fireworks = bursts.length ? true : null
  const bubbles = group.getObjectByName('thought-bubbles')
  if (!bubbles && !fireworks) return null

  if (fireworks) {
    const tl = gsap.timeline()
    bursts.forEach((b, i) => {
      if (reduced && i > 2) {
        b.visible = false
        return
      }
      b.visible = true
      b.scale.setScalar(reduced ? 0.95 : 1)
    })
    return tl
  }

  if (!bubbles) return null
  const kids = bubbles.children
  if (reduced) {
    kids.forEach((b, i) => {
      if (i > 2) {
        b.visible = false
        return
      }
      const spec = b.userData.spec as BubbleSpec
      b.scale.setScalar(0.85 + i * 0.1)
      const sideUnit = Math.abs(b.position.x / (spec?.x || 0.5)) || 1
      b.position.y += (spec?.rise ?? 0.2) * (0.35 + i * 0.25) * sideUnit
      setGroupOpacitySafe(b, 1)
    })
    return null
  }

  const tl = gsap.timeline({ repeat: -1 })
  kids.forEach((b) => {
    const spec = (b.userData.spec ?? {}) as BubbleSpec
    const x0 = b.position.x
    const y0 = b.position.y
    const z0 = b.position.z
    const sideUnit = Math.abs(x0 / (spec.x || 0.5)) || 1
    const dur = spec.dur ?? 1.6
    const start = spec.delay ?? 0
    const fade = { t: 0 }
    gsap.set(b.scale, { x: 0.12, y: 0.12, z: 0.12 })
    gsap.set(b.position, { x: x0, y: y0, z: z0 })
    setGroupOpacitySafe(b, 0)

    tl.fromTo(
      b.scale,
      { x: 0.12, y: 0.12, z: 0.12 },
      { x: 1, y: 1, z: 1, duration: dur * 0.4, ease: 'power2.out' },
      start,
    )
    tl.fromTo(
      b.position,
      { x: x0, y: y0, z: z0 },
      {
        x: x0 + (spec.drift ?? 0.06) * sideUnit,
        y: y0 + (spec.rise ?? 0.28) * sideUnit,
        duration: dur,
        ease: 'sine.out',
      },
      start,
    )
    tl.fromTo(
      fade,
      { t: 0 },
      {
        t: 1,
        duration: 0.28,
        ease: 'power2.out',
        onUpdate: () => setGroupOpacitySafe(b, fade.t),
      },
      start,
    )
    tl.to(
      b.scale,
      { x: 1.16, y: 1.16, z: 1.16, duration: 0.1, ease: 'power2.out' },
      start + dur - 0.22,
    )
    tl.to(
      fade,
      {
        t: 0,
        duration: 0.2,
        ease: 'power1.in',
        onUpdate: () => setGroupOpacitySafe(b, fade.t),
      },
      start + dur - 0.2,
    )
    tl.to(
      b.scale,
      { x: 0.06, y: 0.06, z: 0.06, duration: 0.16, ease: 'power2.in' },
      start + dur - 0.12,
    )
  })
  const last = Math.max(...BUBBLE_SPECS.map((s) => s.delay + s.dur)) + 0.3
  if (tl.duration() < last) tl.to({}, { duration: last - tl.duration() })
  return tl
}

function setGroupOpacitySafe(obj: THREE.Object3D, t: number) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (!mesh.isMesh) return
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const m of mats) {
      if (!m) continue
      const mat = m as THREE.MeshPhysicalMaterial
      if (mat.userData.baseOpacity == null) mat.userData.baseOpacity = mat.opacity
      mat.transparent = true
      mat.opacity = (mat.userData.baseOpacity as number) * t
    }
  })
}

function sleepNightcap(side: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'rest-nightcap'
  const cream = softMat('#F3EEE6', { roughness: 0.52 })
  const lav = softMat('#C9B8E8', { roughness: 0.46 })
  const brim = new THREE.Mesh(new THREE.TorusGeometry(side * 0.105, side * 0.03, 10, 22), cream)
  brim.rotation.x = Math.PI / 2
  brim.scale.set(1.05, 1, 0.55)
  const fold = new THREE.Mesh(
    new THREE.TorusGeometry(side * 0.08, side * 0.022, 8, 16, Math.PI * 1.15),
    cream,
  )
  fold.rotation.set(1.15, 0.1, 0.45)
  fold.position.set(side * 0.02, side * 0.012, side * 0.02)
  const crown = new THREE.Mesh(new THREE.ConeGeometry(side * 0.108, side * 0.22, 16), lav)
  crown.position.set(0, side * 0.1, 0)
  crown.rotation.set(-0.18, 0, 0.38)
  const tip = new THREE.Mesh(new THREE.ConeGeometry(side * 0.05, side * 0.13, 12), lav)
  tip.position.set(side * 0.07, side * 0.22, -side * 0.01)
  tip.rotation.set(-0.1, 0, 0.95)
  const pom = new THREE.Mesh(
    new THREE.SphereGeometry(side * 0.036, 14, 12),
    softMat('#FFFBFF', { roughness: 0.72 }),
  )
  pom.position.set(side * 0.13, side * 0.275, 0)
  g.add(brim, fold, crown, tip, pom)
  g.position.set(side * 0.24, side * 0.52, side * 0.2)
  g.rotation.set(-0.22, -0.22, -0.55)
  g.scale.setScalar(1.18)
  return g
}

function sleepZzz(side: number): THREE.Group {
  const g = new THREE.Group()
  const sizes = [0.09, 0.11, 0.14]
  sizes.forEach((s, i) => {
    const z = letterZ(side * s, side * 0.028, '#5A6EC8')
    z.position.set(side * (0.48 + i * 0.16), side * (0.56 + i * 0.16), side * (0.18 + i * 0.03))
    z.rotation.set(-0.1, -0.15, -0.18 - i * 0.12)
    g.add(z)
  })
  return g
}

function doneCheck(side: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'done-check'
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(side * 0.115, side * 0.115, side * 0.042, 28),
    softMat('#5EE08A', { roughness: 0.34 }),
  )
  disc.rotation.x = Math.PI / 2
  const ck = checkShape(side * 0.13, side * 0.03, '#F7FFF9')
  ck.position.z = side * 0.028
  ck.rotation.z = -0.08
  const blob = contactBlob(side * 0.22, side * 0.12, 0.14)
  blob.position.set(0, -side * 0.08, -side * 0.02)
  g.add(disc, ck, blob)
  g.position.set(side * 0.48, -side * 0.28, side * 0.22)
  g.rotation.set(-0.12, -0.22, -0.08)
  return g
}

function clayFireworks(side: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'done-fireworks'
  const items: { hex: string; x: number; y: number; z: number }[] = [
    { hex: '#FF8A7A', x: 0.16, y: 0.68, z: 0.2 },
    { hex: '#7EE0C0', x: 0.5, y: 0.5, z: 0.2 },
    { hex: '#C9B8FF', x: -0.08, y: 0.64, z: 0.2 },
    { hex: '#FFE27A', x: -0.36, y: 0.42, z: 0.2 },
    { hex: '#FF8A7A', x: 0.44, y: 0.16, z: 0.2 },
    { hex: '#7EE0C0', x: -0.4, y: 0.14, z: 0.2 },
  ]
  items.forEach((p, i) => {
    const burst = sparkTicks(side, 3, p.hex)
    burst.name = `burst-${i}`
    burst.position.set(side * p.x, side * p.y, side * p.z)
    burst.rotation.z = (i - 2) * 0.18
    g.add(burst)
  })
  return g
}

function reviewClipboard(side: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'review-clipboard'
  const board = plate(side * 0.36, side * 0.46, side * 0.04, side * 0.05, ['#F6F0E4', '#E8DFD0', '#D4C8B4'])
  g.add(board)
  const paper = frostPlate(side * 0.3, side * 0.36, side * 0.012, side * 0.03, '#FFFEFA')
  paper.position.set(0, -side * 0.01, side * 0.024)
  g.add(paper)
  const clip = new THREE.Mesh(
    new THREE.CapsuleGeometry(side * 0.028, side * 0.1, 6, 10),
    softMat('#C8D0E0', { roughness: 0.28 }),
  )
  clip.rotation.z = Math.PI / 2
  clip.position.set(0, side * 0.22, side * 0.03)
  g.add(clip)
  const lineMat = softMat('#D5CDBF', { roughness: 0.55 })
  ;[0.08, 0.0, -0.08].forEach((y, i) => {
    const w = i === 2 ? 0.16 : 0.22
    const ln = new THREE.Mesh(new THREE.BoxGeometry(side * w, side * 0.018, side * 0.008), lineMat)
    ln.position.set(-side * 0.02, side * y, side * 0.034)
    g.add(ln)
  })
  const mark = new THREE.Mesh(
    new THREE.CylinderGeometry(side * 0.04, side * 0.04, side * 0.016, 16),
    softMat('#F0C56A', { roughness: 0.4 }),
  )
  mark.rotation.x = Math.PI / 2
  mark.position.set(side * 0.08, side * 0.1, side * 0.036)
  g.add(mark)
  const blob = contactBlob(side * 0.3, side * 0.16, 0.12)
  blob.position.set(0, -side * 0.24, 0)
  g.add(blob)
  g.position.set(side * 0.68, side * 0.08, side * 0.2)
  g.rotation.set(-0.1, -0.38, 0.08)
  return g
}

function questionMark(side: number): THREE.Group {
  const g = questionSolid(side * 0.22, '#4C7CFF')
  g.position.set(side * 0.5, side * 0.62, side * 0.2)
  g.rotation.z = 0.08
  return g
}

function floatingHearts(side: number): THREE.Group {
  const g = new THREE.Group()
  const big = candyHeart(side * 0.11, '#FF3B66')
  big.position.set(side * 0.5, side * 0.58, side * 0.2)
  big.rotation.z = 0.2
  g.add(big)
  const small = candyHeart(side * 0.06, '#FF4A72')
  small.position.set(side * 0.62, side * 0.46, side * 0.16)
  small.rotation.z = -0.25
  g.add(small)
  return g
}
