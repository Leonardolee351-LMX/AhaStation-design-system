import * as THREE from 'three'
import {
  clayMaterial,
  mixHex,
  paintClayColors,
  roundedPlate,
} from './filletedSolid.ts'

/** Shared clay / frost helpers and small primitive builders for role props. */

export function paintSolid(
  geo: THREE.BufferGeometry,
  lit: string,
  mid: string,
  shade: string,
  side: number,
) {
  paintClayColors(geo, side, new THREE.Color(lit), new THREE.Color(mid), new THREE.Color(shade))
}

export function clayMesh(
  geo: THREE.BufferGeometry,
  lit: string,
  mid: string,
  shade: string,
  side: number,
): THREE.Mesh {
  paintSolid(geo, lit, mid, shade, side)
  return new THREE.Mesh(geo, clayMaterial())
}

export function softMat(hex: string, opts?: { opacity?: number; roughness?: number }): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(mixHex(hex, '#FFFFFF', 0.06)),
    roughness: opts?.roughness ?? 0.4,
    metalness: 0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0,
    transparent: (opts?.opacity ?? 1) < 0.99,
    opacity: opts?.opacity ?? 1,
    depthWrite: (opts?.opacity ?? 1) >= 0.99,
  })
}

export function frostedMat(hex = '#F4F8FF'): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    roughness: 0.22,
    metalness: 0,
    clearcoat: 0.28,
    clearcoatRoughness: 0.32,
    transparent: true,
    opacity: 0.92,
    envMapIntensity: 0,
    depthWrite: true,
  })
}

export function glassMat(hex: string, opacity = 0.72): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    roughness: 0.12,
    metalness: 0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
    transparent: true,
    opacity,
    envMapIntensity: 0,
    depthWrite: false,
  })
}

export function plate(
  w: number,
  h: number,
  d: number,
  corner: number,
  colors: [string, string, string],
): THREE.Mesh {
  const geo = roundedPlate(w, h, d, Math.min(d * 0.4, corner * 0.45), corner)
  return clayMesh(geo, colors[0], colors[1], colors[2], Math.max(w, h))
}

export function frostPlate(w: number, h: number, d: number, corner: number, hex = '#F7FAFF'): THREE.Mesh {
  const geo = roundedPlate(w, h, d, Math.min(d * 0.4, corner * 0.45), corner)
  paintSolid(geo, '#FFFFFF', hex, '#D5E0F0', Math.max(w, h))
  return new THREE.Mesh(geo, frostedMat(hex))
}

export function cube(size: number, colors: [string, string, string], corner = size * 0.16): THREE.Mesh {
  return plate(size, size, size * 0.92, corner, colors)
}

export function contactBlob(w: number, d: number, opacity = 0.12): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      map: softBlobTexture(),
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.renderOrder = -1
  return mesh
}

let blobTex: THREE.CanvasTexture | null = null
function softBlobTexture(): THREE.CanvasTexture {
  if (blobTex) return blobTex
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 64)
  g.addColorStop(0, 'rgba(110, 150, 210, 0.55)')
  g.addColorStop(0.45, 'rgba(140, 175, 230, 0.18)')
  g.addColorStop(1, 'rgba(170, 200, 245, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  blobTex = new THREE.CanvasTexture(c)
  blobTex.needsUpdate = true
  return blobTex
}

export function sparkTicks(side: number, count: number, hex = '#FFD84A'): THREE.Group {
  const g = new THREE.Group()
  const mat = softMat(hex, { roughness: 0.32 })
  for (let i = 0; i < count; i++) {
    const h = side * (0.13 + (i % 2) * 0.05)
    const geo = roundedPlate(side * 0.026, h, side * 0.02, side * 0.01, side * 0.012)
    paintSolid(geo, mixHex(hex, '#FFFFFF', 0.35), hex, mixHex(hex, '#E0A010', 0.2), h)
    const mesh = new THREE.Mesh(geo, mat)
    const a = -0.55 + i * 0.55
    mesh.position.set(Math.sin(a) * side * 0.09, Math.cos(a) * side * 0.025, i * side * 0.01)
    mesh.rotation.z = a * 0.4
    g.add(mesh)
  }
  return g
}

export function canvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, w, h)
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function decal(w: number, h: number, tex: THREE.CanvasTexture, z = 0.02): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
  mesh.position.z = z
  return mesh
}

export function codeGlyphTex(color = '#4C86E8', size = 256): THREE.CanvasTexture {
  return canvasTexture(size, size, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = color
    ctx.font = `700 ${Math.round(h * 0.48)}px ui-rounded, "Trebuchet MS", "Segoe UI", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('</>', w / 2, h / 2 + h * 0.04)
  })
}

export function barLine(
  w: number,
  h: number,
  d: number,
  color: string,
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d)
  return new THREE.Mesh(geo, softMat(color))
}

/** Classic involute-ish gear: straight flanks, flat-ish tips, circular bore. */
export function gearGeometry(
  teeth: number,
  rOuter: number,
  rRoot: number,
  holeR: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  const tipFrac = 0.34
  const tooth = (Math.PI * 2) / teeth
  for (let i = 0; i < teeth; i++) {
    const mid = -Math.PI / 2 + i * tooth + tooth / 2
    const tipHalf = (tooth * tipFrac) / 2
    const rootHalf = (tooth * (1 - tipFrac)) / 2
    const pts: [number, number][] = [
      [mid - tipHalf - rootHalf, rRoot],
      [mid - tipHalf - rootHalf * 0.15, rRoot],
      [mid - tipHalf, rOuter],
      [mid + tipHalf, rOuter],
      [mid + tipHalf + rootHalf * 0.15, rRoot],
    ]
    pts.forEach(([a, r], k) => {
      const x = Math.cos(a) * r
      const y = Math.sin(a) * r
      if (i === 0 && k === 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    })
  }
  shape.closePath()
  const hole = new THREE.Path()
  hole.absarc(0, 0, holeR, 0, Math.PI * 2, true)
  shape.holes.push(hole)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.18,
    bevelSize: Math.min(rOuter * 0.04, depth * 0.2),
    bevelSegments: 3,
    curveSegments: 6,
  })
  geo.translate(0, 0, -depth / 2)
  geo.computeVertexNormals()
  return geo
}

export function checkShape(s: number, depth: number, color: string): THREE.Mesh {
  const shape = new THREE.Shape()
  const t = s * 0.18
  shape.moveTo(-s * 0.46, 0.02 * s)
  shape.lineTo(-s * 0.18, -s * 0.28)
  shape.lineTo(s * 0.48, s * 0.42)
  shape.lineTo(s * 0.32, s * 0.55)
  shape.lineTo(-s * 0.2, -s * 0.02)
  shape.lineTo(-s * 0.58, s * 0.16)
  shape.closePath()
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: t * 0.3,
    bevelSize: t * 0.25,
    bevelSegments: 2,
  })
  geo.center()
  return new THREE.Mesh(geo, softMat(color))
}

export function letterZ(size: number, depth: number, color: string): THREE.Mesh {
  const w = size
  const h = size * 1.15
  const t = size * 0.28
  const shape = new THREE.Shape()
  shape.moveTo(-w / 2, h / 2)
  shape.lineTo(w / 2, h / 2)
  shape.lineTo(w / 2, h / 2 - t)
  shape.lineTo(-w / 2 + t * 1.15, -h / 2 + t)
  shape.lineTo(w / 2, -h / 2 + t)
  shape.lineTo(w / 2, -h / 2)
  shape.lineTo(-w / 2, -h / 2)
  shape.lineTo(-w / 2, -h / 2 + t)
  shape.lineTo(w / 2 - t * 1.15, h / 2 - t)
  shape.lineTo(-w / 2, h / 2 - t)
  shape.closePath()
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.25,
    bevelSize: depth * 0.2,
    bevelSegments: 2,
  })
  geo.center()
  paintSolid(geo, mixHex(color, '#FFFFFF', 0.25), color, mixHex(color, '#304080', 0.2), size)
  return new THREE.Mesh(geo, clayMaterial())
}

export function questionSolid(size: number, color: string): THREE.Group {
  const g = new THREE.Group()
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-size * 0.28, size * 0.18, 0),
    new THREE.Vector3(-size * 0.32, size * 0.62, 0),
    new THREE.Vector3(size * 0.42, size * 0.7, 0),
    new THREE.Vector3(size * 0.08, size * 0.08, 0),
  )
  const hook = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 24, size * 0.09, 8, false),
    softMat(color),
  )
  g.add(hook)
  const stem = new THREE.Mesh(
    new THREE.CapsuleGeometry(size * 0.09, size * 0.16, 6, 10),
    softMat(color),
  )
  stem.position.set(size * 0.08, size * 0.0, 0)
  g.add(stem)
  const dot = new THREE.Mesh(new THREE.SphereGeometry(size * 0.12, 16, 12), softMat(color))
  dot.position.set(size * 0.06, -size * 0.38, 0)
  g.add(dot)
  return g
}

function heartGeometry(s: number): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(0, 6)
  shape.bezierCurveTo(0, 2, -6, -2, -10, -2)
  shape.bezierCurveTo(-16, -2, -16, 6, -16, 6)
  shape.bezierCurveTo(-16, 11, -8, 16.5, 0, 21)
  shape.bezierCurveTo(8, 16.5, 16, 11, 16, 6)
  shape.bezierCurveTo(16, 6, 16, -2, 10, -2)
  shape.bezierCurveTo(6, -2, 0, 2, 0, 6)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 5,
    bevelEnabled: true,
    bevelThickness: 1.4,
    bevelSize: 1.2,
    bevelSegments: 2,
  })
  geo.scale(s / 16, -s / 16, s / 16)
  geo.center()
  geo.computeVertexNormals()
  return geo
}

export function heartSolid(s: number, colors: [string, string, string]): THREE.Mesh {
  return clayMesh(heartGeometry(s), colors[0], colors[1], colors[2], s * 2)
}

/** Saturated candy heart — no vertex-color white wash, slight warm emissive. */
export function candyHeart(s: number, hex = '#FF3B66'): THREE.Mesh {
  return new THREE.Mesh(
    heartGeometry(s),
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      roughness: 0.28,
      metalness: 0.02,
      clearcoat: 0.2,
      clearcoatRoughness: 0.32,
      emissive: new THREE.Color('#FF2D55'),
      emissiveIntensity: 0.28,
      sheen: 0.2,
      sheenColor: new THREE.Color('#FF8AA3'),
      envMapIntensity: 0,
    }),
  )
}

export function arrowTube(
  from: THREE.Vector3,
  mid: THREE.Vector3,
  to: THREE.Vector3,
  radius: number,
  color: string,
): THREE.Group {
  const g = new THREE.Group()
  const curve = new THREE.QuadraticBezierCurve3(from, mid, to)
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 8, false), softMat(color)))
  const dir = curve.getTangent(1).normalize()
  const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.1, radius * 5, 10), softMat(color))
  head.position.copy(to)
  head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
  g.add(head)
  return g
}

export function paletteShape(w: number, h: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  // Kidney / classic painter palette, thumb hole on the right.
  shape.moveTo(-w * 0.48, 0)
  shape.bezierCurveTo(-w * 0.48, h * 0.55, -w * 0.1, h * 0.52, w * 0.18, h * 0.42)
  shape.bezierCurveTo(w * 0.48, h * 0.32, w * 0.52, h * 0.08, w * 0.4, -h * 0.08)
  shape.bezierCurveTo(w * 0.28, -h * 0.22, w * 0.22, -h * 0.42, -w * 0.02, -h * 0.48)
  shape.bezierCurveTo(-w * 0.42, -h * 0.52, -w * 0.52, -h * 0.22, -w * 0.48, 0)
  const hole = new THREE.Path()
  hole.absarc(w * 0.26, h * 0.04, Math.min(w, h) * 0.1, 0, Math.PI * 2, true)
  shape.holes.push(hole)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.28,
    bevelSize: depth * 0.22,
    bevelSegments: 3,
    curveSegments: 20,
  })
  geo.translate(0, 0, -depth / 2)
  geo.computeVertexNormals()
  return geo
}

export function curledPage(w: number, h: number, curl = 0.22): THREE.BufferGeometry {
  const segsW = 18
  const segsH = 10
  const geo = new THREE.PlaneGeometry(w, h, segsW, segsH)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const t = (x / w + 0.5)
    const lift = Math.pow(Math.max(0, t - 0.55) / 0.45, 1.35) * h * curl
    const roll = Math.pow(Math.max(0, t - 0.7) / 0.3, 1.6) * w * 0.08
    pos.setY(i, pos.getY(i) + lift * 0.15)
    pos.setZ(i, lift + roll)
  }
  geo.computeVertexNormals()
  return geo
}

export function capsule(r: number, len: number, colors: [string, string, string]): THREE.Mesh {
  const geo = new THREE.CapsuleGeometry(r, len, 8, 16)
  return clayMesh(geo, colors[0], colors[1], colors[2], len + r * 2)
}


export function setGroupOpacity(root: THREE.Object3D, opacity: number) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh || !mesh.material) return
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const raw of mats) {
      const mat = raw as THREE.MeshPhysicalMaterial & { userData: { baseOpacity?: number } }
      if (typeof mat.opacity !== 'number') continue
      if (mat.userData.baseOpacity == null) mat.userData.baseOpacity = mat.opacity
      const next = mat.userData.baseOpacity * opacity
      mat.transparent = next < 0.99 || mat.transparent
      mat.opacity = next
    }
  })
}
