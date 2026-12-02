import { useEffect, useLayoutEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import * as THREE from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import {
  DEFAULT_EDGES,
  DEFAULT_EYES,
  GEOMETRY,
  HERO_EXTRUDE,
  lightVector,
  puzzleLayout,
  roleColor,
  sealConcaveEdges,
} from '../rules/index.ts'
import type { EdgeMap, EyeParams, LightParams, RoleId } from '../rules/index.ts'
import { DEFAULT_LIGHT, PuzzleAgent } from './PuzzleAgent.tsx'

export type HeroExtrudeProps = {
  width?: number
  height?: number
  /** SVG / eye overlay size, same units as PuzzleAgent. */
  size?: number
  role?: RoleId
  edges?: EdgeMap
  eyes?: EyeParams
  blink?: number
  light?: LightParams
  rotationX?: number
  rotationY?: number
  rotationZ?: number
  fov?: number
  className?: string
  style?: CSSProperties
  label?: string
}

type Rig = {
  webgl: THREE.WebGLRenderer
  css: CSS3DRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  group: THREE.Group
  eyesObj: CSS3DObject
  key: THREE.DirectionalLight
  fill: THREE.DirectionalLight
  rim: THREE.DirectionalLight
  hemi: THREE.HemisphereLight
  amb: THREE.AmbientLight
  body: THREE.Object3D
}


function clamp01(t: number) {
  return Math.min(1, Math.max(0, t))
}

/**
 * Round sharp corners of a shape (socket / tab necks) so ExtrudeGeometry
 * bevel does not self-intersect. Already-smooth circular caps stay as-is
 * because their per-segment turn is small.
 */
function filletSharpCorners(shape: THREE.Shape, radius: number): THREE.Shape {
  const next = new THREE.Shape()
  const pts = filletPolyline(shape.getPoints(72), radius)
  if (pts.length < 3) return shape
  next.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length; i++) next.lineTo(pts[i].x, pts[i].y)
  next.closePath()
  for (const hole of shape.holes) {
    const hp = filletPolyline(hole.getPoints(48), radius)
    if (hp.length < 3) continue
    const h = new THREE.Path()
    h.moveTo(hp[0].x, hp[0].y)
    for (let i = 1; i < hp.length; i++) h.lineTo(hp[i].x, hp[i].y)
    h.closePath()
    next.holes.push(h)
  }
  return next
}

function filletPolyline(raw: THREE.Vector2[], radius: number): THREE.Vector2[] {
  if (raw.length < 3 || radius <= 0) return raw.map((p) => p.clone())
  const pts: THREE.Vector2[] = []
  for (const p of raw) {
    const last = pts[pts.length - 1]
    if (!last || last.distanceTo(p) > 1e-4) pts.push(p.clone())
  }
  if (pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-4) pts.pop()
  const n = pts.length
  if (n < 3) return pts
  const out: THREE.Vector2[] = []
  const minTurn = (18 * Math.PI) / 180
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
    // Inward normal relative to the incoming edge (matches the turn).
    const nx = cross >= 0 ? -u1.y : u1.y
    const ny = cross >= 0 ? u1.x : -u1.x
    const center = p1.clone().add(new THREE.Vector2(nx, ny).multiplyScalar(r))
    let a1 = Math.atan2(p1.y - center.y, p1.x - center.x)
    let a2 = Math.atan2(p2.y - center.y, p2.x - center.x)
    let delta = a2 - a1
    if (cross >= 0 && delta < 0) delta += Math.PI * 2
    if (cross < 0 && delta > 0) delta -= Math.PI * 2
    const steps = Math.max(3, Math.round((Math.abs(delta) / Math.PI) * 10))
    out.push(p1)
    for (let s = 1; s < steps; s++) {
      const a = a1 + (delta * s) / steps
      out.push(new THREE.Vector2(center.x + Math.cos(a) * r, center.y + Math.sin(a) * r))
    }
    out.push(p2)
  }
  return out
}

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

/** Parse the rule-driven SVG path into Three shapes, centered, Y-up. */
function shapesFromPath(d: string, cx: number, cy: number): THREE.Shape[] {
  const loader = new SVGLoader()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><g transform="translate(${-cx} ${cy}) scale(1 -1)"><path fill="black" d="${d}"/></g></svg>`
  const data = loader.parse(svg)
  const shapes: THREE.Shape[] = []
  for (const path of data.paths) {
    shapes.push(...SVGLoader.createShapes(path))
  }
  return shapes
}

function extrudeParams(
  depth: number,
  bevel: 'core' | 'rim',
): THREE.ExtrudeGeometryOptions {
  if (bevel === 'rim') {
    const size = HERO_EXTRUDE.rimBevelSize
    return {
      depth,
      bevelEnabled: size > 0,
      bevelThickness: HERO_EXTRUDE.rimBevelThickness,
      bevelSize: size,
      bevelOffset: -size,
      bevelSegments: HERO_EXTRUDE.rimBevelSegments,
      curveSegments: HERO_EXTRUDE.curveSegments,
      steps: 1,
    }
  }
  const size = HERO_EXTRUDE.bevelSize
  return {
    depth,
    bevelEnabled: true,
    bevelThickness: HERO_EXTRUDE.bevelThickness,
    bevelSize: size,
    bevelOffset: -size,
    bevelSegments: HERO_EXTRUDE.bevelSegments,
    curveSegments: HERO_EXTRUDE.curveSegments,
    steps: 1,
  }
}

function makeExtruded(
  d: string,
  cx: number,
  cy: number,
  depth: number,
  px: number,
  bevel: 'core' | 'rim',
): THREE.ExtrudeGeometry {
  const shapes = shapesFromPath(d, cx, cy).map((s) =>
    filletSharpCorners(s, HERO_EXTRUDE.neckFillet),
  )
  if (shapes.length === 0) {
    throw new Error('hero path produced no shapes')
  }
  const geo = new THREE.ExtrudeGeometry(shapes, extrudeParams(depth, bevel))
  geo.scale(px, px, px)
  geo.computeVertexNormals()
  return geo
}

function paintVertexColors(
  geo: THREE.BufferGeometry,
  sidePx: number,
  lit: THREE.Color,
  mid: THREE.Color,
  shade: THREE.Color,
) {
  const pos = geo.attributes.position
  const col = new Float32Array(pos.count * 3)
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    // Pale cyan-white at upper-left, mid sky, slightly violet lower-right.
    const t = clamp01(0.5 - (x / sidePx) * 0.9 + (y / sidePx) * 0.48)
    if (t < 0.42) c.lerpColors(shade, mid, t / 0.42)
    else c.lerpColors(mid, lit, (t - 0.42) / 0.58)
    // One broad milky highlight on the upper-left of the front cap.
    const hx = (x / sidePx + 0.20) / 0.58
    const hy = (y / sidePx - 0.14) / 0.44
    const hz = Math.max(0, 0.45 - z / sidePx)
    const hl = Math.exp(-(hx * hx + hy * hy)) * (1 - hz)
    c.lerp(new THREE.Color('#F7FBFF'), 0.55 * hl)
    const back = clamp01(0.35 - z / sidePx) * 0.12
    c.multiplyScalar(1 - back)
    col[i * 3] = c.r
    col[i * 3 + 1] = c.g
    col[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
}

function clayMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.62,
    metalness: 0,
    clearcoat: 0.04,
    clearcoatRoughness: 0.7,
    sheen: 0.32,
    sheenColor: new THREE.Color('#E8F4FF'),
    sheenRoughness: 0.72,
    specularIntensity: 0.3,
    specularColor: new THREE.Color('#F5FAFF'),
    flatShading: false,
    side: THREE.FrontSide,
  })
}

function zExtent(geo: THREE.BufferGeometry): { min: number; max: number } {
  geo.computeBoundingBox()
  const bb = geo.boundingBox
  if (!bb) return { min: 0, max: 0 }
  return { min: bb.min.z, max: bb.max.z }
}

function hasConcave(edges: EdgeMap): boolean {
  return (
    edges.top === 'input' ||
    edges.right === 'input' ||
    edges.bottom === 'input' ||
    edges.left === 'input'
  )
}

function buildBody(
  edges: EdgeMap,
  px: number,
  lit: THREE.Color,
  mid: THREE.Color,
  shade: THREE.Color,
): { object: THREE.Object3D; frontZ: number } {
  const layout = puzzleLayout(edges, GEOMETRY.side, 'hero')
  const sidePx = layout.side * px
  const T = HERO_EXTRUDE.total * px
  const pocket = HERO_EXTRUDE.pocket
  const overlap = HERO_EXTRUDE.overlap
  const coreBevelZ = HERO_EXTRUDE.bevelThickness * 2
  const rimBevelZ = HERO_EXTRUDE.rimBevelThickness * 2
  const group = new THREE.Group()
  const mat = clayMaterial()

  const paint = (geo: THREE.ExtrudeGeometry) => {
    paintVertexColors(geo, sidePx, lit, mid, shade)
  }

  if (!hasConcave(edges)) {
    const depth = Math.max(2, HERO_EXTRUDE.total - coreBevelZ)
    const geo = makeExtruded(layout.d, layout.cx, layout.cy, depth, px, 'core')
    paint(geo)
    const mesh = new THREE.Mesh(geo, mat)
    const z = zExtent(geo)
    const midZ = (z.min + z.max) / 2
    mesh.position.z = -midZ
    group.add(mesh)
    return { object: group, frontZ: z.max - midZ }
  }

  // Front rim: the socketed silhouette, forming the lips of each pocket.
  const rimDepth = Math.max(0.8, pocket - rimBevelZ)
  const rimGeo = makeExtruded(layout.d, layout.cx, layout.cy, rimDepth, px, 'rim')
  paint(rimGeo)
  const rim = new THREE.Mesh(rimGeo, mat)
  const rimZ = zExtent(rimGeo)
  rim.position.z = T / 2 - rimZ.max
  group.add(rim)

  // Back core: concave edges sealed, so looking into a socket hits a clay wall.
  const coreLayout = puzzleLayout(sealConcaveEdges(edges), GEOMETRY.side, 'hero')
  const coreThick = HERO_EXTRUDE.total - pocket + overlap
  const coreDepth = Math.max(2, coreThick - coreBevelZ)
  const coreGeo = makeExtruded(coreLayout.d, coreLayout.cx, coreLayout.cy, coreDepth, px, 'core')
  paint(coreGeo)
  const core = new THREE.Mesh(coreGeo, mat)
  const coreZ = zExtent(coreGeo)
  core.position.z = -T / 2 - coreZ.min
  group.add(core)

  return { object: group, frontZ: T / 2 }
}

/**
 * Procedural 3D hero: the same 2/3-circle path, lightly extruded with a
 * rounded chamfer. Eyes stay the existing volumetric SVG pair, parked on
 * the front cap via CSS3D so blink / pupil still update live.
 */
export function HeroExtrude({
  width = 520,
  height = 520,
  size = 440,
  role = 'collaborate',
  edges = DEFAULT_EDGES,
  eyes = DEFAULT_EYES,
  blink = 1,
  light = DEFAULT_LIGHT,
  rotationX = 0,
  rotationY = 0,
  rotationZ = 0,
  fov = 32,
  className,
  style,
  label = '主 Agent',
}: HeroExtrudeProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const webglHostRef = useRef<HTMLDivElement>(null)
  const cssHostRef = useRef<HTMLDivElement>(null)
  const holderRef = useRef<HTMLDivElement>(null)
  const eyesRef = useRef<HTMLDivElement>(null)
  const rigRef = useRef<Rig | null>(null)
  const propsRef = useRef({
    width,
    height,
    size,
    fov,
    rotationX,
    rotationY,
    rotationZ,
    edges,
    role,
    light,
  })
  propsRef.current = { width, height, size, fov, rotationX, rotationY, rotationZ, edges, role, light }

  useLayoutEffect(() => {
    const webglHost = webglHostRef.current
    const cssHost = cssHostRef.current
    const holder = holderRef.current
    const eyesEl = eyesRef.current
    if (!webglHost || !cssHost || !holder || !eyesEl) return

    const { width: w, height: h, fov: startFov } = propsRef.current
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(startFov, w / h, 1, 5000)
    const vFov = (startFov * Math.PI) / 180
    camera.position.z = h / 2 / Math.tan(vFov / 2)

    const webgl = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    webgl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    webgl.setSize(w, h)
    webgl.setClearColor(0x000000, 0)
    webgl.outputColorSpace = THREE.SRGBColorSpace
    webgl.toneMapping = THREE.ACESFilmicToneMapping
    webgl.toneMappingExposure = 1.02
    webglHost.appendChild(webgl.domElement)
    Object.assign(webgl.domElement.style, {
      width: `${w}px`,
      height: `${h}px`,
      display: 'block',
    })

    const css = new CSS3DRenderer()
    css.setSize(w, h)
    Object.assign(css.domElement.style, {
      width: `${w}px`,
      height: `${h}px`,
      position: 'absolute',
      left: '0',
      top: '0',
      pointerEvents: 'none',
    })
    cssHost.appendChild(css.domElement)

    const group = new THREE.Group()
    scene.add(group)

    const eyesObj = new CSS3DObject(eyesEl)
    group.add(eyesObj)

    const hemi = new THREE.HemisphereLight('#F3F8FF', '#8A86C8', 0.42)
    scene.add(hemi)
    const amb = new THREE.AmbientLight('#D6E7FF', 0.16)
    scene.add(amb)
    const key = new THREE.DirectionalLight('#F7FBFF', 0.95)
    key.position.set(-0.85, 1.05, 1.35)
    scene.add(key)
    const fill = new THREE.DirectionalLight('#B7D4FF', 0.22)
    fill.position.set(0.55, 0.15, 1.15)
    scene.add(fill)
    const rim = new THREE.DirectionalLight('#7A7AD0', 0.3)
    rim.position.set(1.15, -0.85, -0.35)
    scene.add(rim)

    const body = new THREE.Group()
    group.add(body)

    rigRef.current = {
      webgl,
      css,
      scene,
      camera,
      group,
      eyesObj,
      key,
      fill,
      rim,
      hemi,
      amb,
      body,
    }

    return () => {
      disposeBody(body)
      group.remove(eyesObj)
      if (eyesEl.parentNode !== holder) holder.appendChild(eyesEl)
      webgl.dispose()
      if (webgl.domElement.parentNode === webglHost) webglHost.removeChild(webgl.domElement)
      if (css.domElement.parentNode === cssHost) cssHost.removeChild(css.domElement)
      rigRef.current = null
    }
  }, [width, height, fov])

  useEffect(() => {
    const rig = rigRef.current
    if (!rig) return
    const { size, edges, role, light, rotationX, rotationY, rotationZ, width: w, height: h, fov: f } = propsRef.current

    rig.camera.fov = f
    rig.camera.aspect = w / h
    const vFov = (f * Math.PI) / 180
    rig.camera.position.z = h / 2 / Math.tan(vFov / 2)
    rig.camera.updateProjectionMatrix()
    rig.webgl.setSize(w, h)
    rig.css.setSize(w, h)

    const token = roleColor(role)
    const lit = new THREE.Color(mixHex(token.from, '#FFFFFF', 0.5))
    const mid = new THREE.Color(token.mid)
    const shade = new THREE.Color(mixHex(token.to, '#6A74C8', 0.48))
    const layout = puzzleLayout(edges, GEOMETRY.side, 'hero')
    const px = size / layout.viewSize

    disposeBody(rig.body)
    const built = buildBody(edges, px, lit, mid, shade)
    rig.body.add(built.object)
    rig.eyesObj.position.set(0, 0, built.frontZ + 1.5)

    const intens = light.intensity
    const lv = lightVector(light.angle)
    // SVG y-down light vector → Three y-up: flip Y. Keep lights in world space.
    rig.key.position.set(lv.x * 1.6, -lv.y * 1.6, 1.35)
    rig.key.intensity = 0.4 + 0.75 * intens
    rig.fill.intensity = 0.1 + 0.14 * intens
    rig.rim.intensity = 0.14 + 0.22 * intens
    rig.hemi.intensity = 0.28 + 0.18 * intens
    rig.amb.intensity = 0.1 + 0.1 * intens

    rig.group.rotation.set(
      (rotationX * Math.PI) / 180,
      (rotationY * Math.PI) / 180,
      (rotationZ * Math.PI) / 180,
    )
    rig.webgl.render(rig.scene, rig.camera)
    rig.css.render(rig.scene, rig.camera)
  }, [width, height, fov, size, edges, role, light, rotationX, rotationY, rotationZ])

  return (
    <div
      ref={hostRef}
      className={className}
      role="img"
      aria-label={label}
      style={{
        width,
        height,
        position: 'relative',
        overflow: 'visible',
        pointerEvents: 'none',
        ...style,
      }}
    >
      <div ref={webglHostRef} style={{ width, height, overflow: 'visible' }} />
      <div
        ref={cssHostRef}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          overflow: 'visible',
          pointerEvents: 'none',
        }}
      />
      <div
        ref={holderRef}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 0,
          height: 0,
          overflow: 'visible',
        }}
      >
        <div ref={eyesRef} style={{ width: size, height: size }}>
          <PuzzleAgent
            size={size}
            role={role}
            profile="hero"
            edges={edges}
            eyes={eyes}
            blink={blink}
            light={light}
            showGround={false}
            parts="eyes"
            label={label}
          />
        </div>
      </div>
    </div>
  )
}

function disposeBody(body: THREE.Object3D) {
  const leftover = [...body.children]
  for (const child of leftover) {
    child.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.isMesh) {
        mesh.geometry?.dispose()
        const mat = mesh.material
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose())
        else mat?.dispose()
      }
    })
    body.remove(child)
  }
}
