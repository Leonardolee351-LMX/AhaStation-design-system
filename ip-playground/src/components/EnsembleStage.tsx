import { useEffect, useId, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import * as THREE from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js'
import {
  GEOMETRY,
  HERO_FILLET,
  amountsFromEdges,
  ensembleBodyPaint,
  lightVector,
  puzzleLayoutFromAmounts,
  sampleHeroContour,
  type LightParams,
} from '../rules/index.ts'
import type { EnsemblePiece } from '../rules/ensemble.ts'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.ts'
import { useTweenedAgent } from '../hooks/useTweenedAgent.ts'
import { DEFAULT_LIGHT, PuzzleAgent } from './PuzzleAgent.tsx'
import {
  buildHeroFilletSolid,
  clayMaterial,
  disposeObject,
  isHeroFilletGeometry,
  paintHeroBody,
  updateHeroFilletSolid,
} from './filletedSolid.ts'

export type { EnsemblePiece }

type PieceRig = {
  key: string
  root: THREE.Group
  puppet: THREE.Group
  body: THREE.Group
  mesh: THREE.Mesh | null
  eyesObj: CSS3DObject | null
  contact: THREE.Mesh
}

type Rig = {
  webgl: THREE.WebGLRenderer
  css: CSS3DRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  stage: THREE.Group
  key: THREE.DirectionalLight
  fill: THREE.DirectionalLight
  hemi: THREE.HemisphereLight
  amb: THREE.AmbientLight
  pieces: Map<string, PieceRig>
  spark: THREE.Group
  raf: number
  tweens: gsap.core.Tween[]
}

/**
 * One WebGL + CSS3D scene for official 子 Agent combos.
 * Same filleted solid, GraphicFace, weak contact shadows as the main hero.
 */
export function EnsembleStage({
  width = 720,
  height = 560,
  pieces,
  playKey = 0,
  rotationX = -6,
  rotationY = -10,
  rotationZ = -4,
  sparks = false,
  light = DEFAULT_LIGHT,
  label = '子 Agent 组合',
}: {
  width?: number
  height?: number
  pieces: EnsemblePiece[]
  playKey?: number
  rotationX?: number
  rotationY?: number
  rotationZ?: number
  sparks?: boolean
  light?: LightParams
  label?: string
}) {
  const reduced = usePrefersReducedMotion()
  const webglHostRef = useRef<HTMLDivElement>(null)
  const cssHostRef = useRef<HTMLDivElement>(null)
  const holderRef = useRef<HTMLDivElement>(null)
  const rigRef = useRef<Rig | null>(null)
  const eyeEls = useRef(new Map<string, HTMLDivElement>())
  const propsRef = useRef({ pieces, playKey, rotationX, rotationY, rotationZ, sparks, light, width, height, reduced, sizeReady: false })
  propsRef.current = { pieces, playKey, rotationX, rotationY, rotationZ, sparks, light, width, height, reduced, sizeReady: propsRef.current.sizeReady }

  useLayoutEffect(() => {
    const webglHost = webglHostRef.current
    const cssHost = cssHostRef.current
    const holder = holderRef.current
    if (!webglHost || !cssHost || !holder) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, width / height, 1, 5000)
    const vFov = (32 * Math.PI) / 180
    camera.position.z = height / 2 / Math.tan(vFov / 2)

    const webgl = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    webgl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    webgl.setSize(width, height)
    webgl.setClearColor(0x000000, 0)
    webgl.outputColorSpace = THREE.SRGBColorSpace
    webgl.toneMapping = THREE.NoToneMapping
    webglHost.appendChild(webgl.domElement)
    Object.assign(webgl.domElement.style, { width: `${width}px`, height: `${height}px`, display: 'block' })

    const css = new CSS3DRenderer()
    css.setSize(width, height)
    Object.assign(css.domElement.style, {
      width: `${width}px`,
      height: `${height}px`,
      position: 'absolute',
      left: '0',
      top: '0',
      pointerEvents: 'none',
    })
    cssHost.appendChild(css.domElement)

    const stage = new THREE.Group()
    scene.add(stage)

    const hemi = new THREE.HemisphereLight('#FFFFFF', '#DCE8FF', 0.95)
    scene.add(hemi)
    const amb = new THREE.AmbientLight('#F8FBFF', 1.12)
    scene.add(amb)
    const key = new THREE.DirectionalLight('#FFFFFF', 0.95)
    key.position.set(-0.85, 1.05, 1.4)
    scene.add(key)
    const fill = new THREE.DirectionalLight('#EAF4FF', 0.48)
    fill.position.set(0.7, 0.25, 1.15)
    scene.add(fill)

    const spark = new THREE.Group()
    spark.name = 'sparks'
    stage.add(spark)

    const rig: Rig = {
      webgl,
      css,
      scene,
      camera,
      stage,
      key,
      fill,
      hemi,
      amb,
      pieces: new Map(),
      spark,
      raf: 0,
      tweens: [],
    }
    rigRef.current = rig

    const tick = () => {
      const r = rigRef.current
      if (!r) return
      r.webgl.render(r.scene, r.camera)
      r.css.render(r.scene, r.camera)
      r.raf = requestAnimationFrame(tick)
    }
    rig.raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rig.raf)
      rig.tweens.forEach((tw) => tw.kill())
      for (const piece of rig.pieces.values()) disposePiece(piece, holder)
      rig.pieces.clear()
      disposeObject(spark)
      webgl.dispose()
      if (webgl.domElement.parentNode === webglHost) webglHost.removeChild(webgl.domElement)
      if (css.domElement.parentNode === cssHost) cssHost.removeChild(css.domElement)
      rigRef.current = null
    }
  }, [width, height])

  useEffect(() => {
    const rig = rigRef.current
    const holder = holderRef.current
    if (!rig || !holder) return
    const p = propsRef.current
    const intens = p.light.intensity
    const lv = lightVector(p.light.angle)
    rig.camera.aspect = p.width / p.height
    const vFov = (32 * Math.PI) / 180
    rig.camera.position.z = p.height / 2 / Math.tan(vFov / 2)
    rig.camera.updateProjectionMatrix()
    rig.webgl.setSize(p.width, p.height)
    rig.css.setSize(p.width, p.height)
    rig.key.position.set(lv.x * 1.6, -lv.y * 1.6, 1.4)
    rig.key.intensity = 0.55 + 0.5 * intens
    rig.fill.intensity = 0.28 + 0.24 * intens
    rig.hemi.intensity = 0.78 + 0.28 * intens
    rig.amb.intensity = 0.98 + 0.28 * intens
    rig.stage.rotation.set((p.rotationX * Math.PI) / 180, (p.rotationY * Math.PI) / 180, (p.rotationZ * Math.PI) / 180)
  }, [width, height, light.angle, light.intensity, rotationX, rotationY, rotationZ])

  const pieceKey = pieces.map((pc) => pc.key).join('|')

  useEffect(() => {
    const rig = rigRef.current
    const holder = holderRef.current
    if (!rig || !holder) return
    const p = propsRef.current
    syncPieces(rig, holder, p.pieces, eyeEls.current, p.reduced)
    syncSparks(rig.spark, p.sparks, p.pieces)
    playEnter(rig, p.pieces, p.reduced, p.playKey)
  }, [pieceKey, playKey, sparks, pieces])

  return (
    <div
      role="img"
      aria-label={label}
      style={{ width, height, position: 'relative', overflow: 'visible', pointerEvents: 'none' }}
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
      <div ref={holderRef} style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, overflow: 'visible' }}>
        {Array.from({ length: 8 }, (_, i) => {
          const pc = pieces[i]
          return (
            <PieceEyes
              key={`slot-${i}`}
              slotKey={`slot-${i}`}
              piece={pc && pc.face !== 'back' ? pc : null}
              onEl={(el) => {
                if (el) eyeEls.current.set(`slot-${i}`, el)
                else eyeEls.current.delete(`slot-${i}`)
              }}
            />
          )
        })}
      </div>
    </div>
  )
}

function PieceEyes({
  slotKey,
  piece,
  onEl,
}: {
  slotKey: string
  piece: EnsemblePiece | null
  onEl: (el: HTMLDivElement | null) => void
}) {
  const uid = useId().replace(/:/g, '')
  const eyes = piece?.eyes ?? { pupilX: 0, pupilY: 0, openness: 1, gaze: 'parallel' as const, faceStyle: 'look' as const }
  const motion = useTweenedAgent({ eyes }, { breath: 0, pauseIdle: !piece, layoutKey: slotKey })
  const size = piece?.size ?? 8
  return (
    <div
      ref={onEl}
      style={{ width: size, height: size, visibility: piece ? 'visible' : 'hidden' }}
    >
      {piece ? (
        <PuzzleAgent
          id={`ens-${uid}`}
          size={size}
          role={piece.role}
          profile="hero"
          edges={piece.edges}
          eyes={motion.eyes}
          blink={motion.blink}
          light={DEFAULT_LIGHT}
          showGround={false}
          parts="eyes"
          label={piece.key}
        />
      ) : null}
    </div>
  )
}

function slotKey(i: number) {
  return `slot-${i}`
}

function syncPieces(
  rig: Rig,
  holder: HTMLDivElement,
  pieces: EnsemblePiece[],
  eyeEls: Map<string, HTMLDivElement>,
  reduced: boolean,
) {
  const max = Math.max(8, pieces.length)
  for (let i = 0; i < max; i++) {
    const key = slotKey(i)
    const pc = pieces[i]
    let pr = rig.pieces.get(key)
    if (!pc) {
      if (pr) pr.root.visible = false
      continue
    }
    if (!pr) {
      const root = new THREE.Group()
      const puppet = new THREE.Group()
      const body = new THREE.Group()
      const contact = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: softContactTexture(),
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
        }),
      )
      contact.rotation.x = -Math.PI / 2
      puppet.add(body)
      root.add(puppet)
      root.add(contact)
      rig.stage.add(root)
      pr = { key, root, puppet, body, mesh: null, eyesObj: null, contact }
      rig.pieces.set(key, pr)
    }
    pr.root.visible = true

    const paint = ensembleBodyPaint(pc.role, pc.face)
    const amounts = amountsFromEdges(pc.edges)
    const layout = puzzleLayoutFromAmounts(amounts, GEOMETRY.side, 'hero')
    const px = pc.size / layout.viewSize
    const contour = sampleHeroContour(amounts, layout.side)
    const frontZ = (HERO_FILLET.depth / 2 + HERO_FILLET.radius) * px

    if (pr.mesh && isHeroFilletGeometry(pr.mesh.geometry)) {
      const ok = updateHeroFilletSolid(pr.mesh.geometry, contour)
      if (!ok) {
        const geo = buildHeroFilletSolid(contour)
        paintHeroBody(geo, layout.side, paint)
        const prev = pr.mesh.geometry
        pr.mesh.geometry = geo
        prev.dispose()
      } else {
        paintHeroBody(pr.mesh.geometry, layout.side, paint)
      }
    } else {
      if (pr.mesh) {
        pr.mesh.geometry.dispose()
        pr.body.remove(pr.mesh)
        pr.mesh = null
      }
      const geo = buildHeroFilletSolid(contour)
      paintHeroBody(geo, layout.side, paint)
      const mesh = new THREE.Mesh(geo, clayMaterial())
      pr.body.add(mesh)
      pr.mesh = mesh
    }
    pr.mesh.scale.setScalar(px)

    pr.root.position.set(pc.x, -pc.y, pc.z * 10)
    pr.root.rotation.set(
      ((pc.rotationX ?? 0) * Math.PI) / 180,
      ((pc.rotationY ?? 0) * Math.PI) / 180,
      ((pc.rotation ?? 0) * Math.PI) / 180,
    )

    const half = layout.side * px * 0.55
    pr.contact.scale.set(half * 2.1, half * 1.05, 1)
    pr.contact.position.set(0, -half * 0.8, 0)
    pr.contact.visible = pc.face === 'front'

    const eyeEl = eyeEls.get(key)
    if (pc.face === 'front' && eyeEl) {
      if (!pr.eyesObj) {
        pr.eyesObj = new CSS3DObject(eyeEl)
        pr.puppet.add(pr.eyesObj)
      } else if (pr.eyesObj.element !== eyeEl) {
        pr.puppet.remove(pr.eyesObj)
        pr.eyesObj = new CSS3DObject(eyeEl)
        pr.puppet.add(pr.eyesObj)
      }
      pr.eyesObj.position.set(0, 0, frontZ + 1.2)
      pr.eyesObj.visible = true
    } else if (pr.eyesObj) {
      pr.eyesObj.visible = false
    }
  }
  void holder
  void reduced
}

function playEnter(rig: Rig, pieces: EnsemblePiece[], reduced: boolean, playKey: number) {
  rig.tweens.forEach((tw) => tw.kill())
  rig.tweens = []
  pieces.forEach((_pc, i) => {
    const pr = rig.pieces.get(slotKey(i))
    if (!pr) return
    pr.puppet.position.set(0, 0, 0)
    pr.puppet.scale.set(1, 1, 1)
    if (reduced) return
    pr.puppet.scale.setScalar(0.86)
    pr.puppet.position.y = 14
    const tw = gsap.to(pr.puppet.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: 0.46,
      delay: 0.05 + i * 0.06,
      ease: 'power3.out',
    })
    const twY = gsap.to(pr.puppet.position, {
      y: 0,
      duration: 0.46,
      delay: 0.05 + i * 0.06,
      ease: 'power3.out',
    })
    rig.tweens.push(tw, twY)
  })
  void playKey
}

function syncSparks(group: THREE.Group, on: boolean, pieces: EnsemblePiece[]) {
  disposeObject(group)
  if (!on) return
  const ticks = [
    { x: 18, y: 118, z: 24, rz: 0.5, len: 16 },
    { x: 36, y: 132, z: 20, rz: 1.05, len: 12 },
  ]
  if (pieces.length > 3) {
    ticks[0].x = 70
    ticks[0].y = 150
    ticks[1].x = 92
    ticks[1].y = 168
  }
  for (const t of ticks) {
    const geo = new THREE.CapsuleGeometry(2.1, t.len, 4, 8)
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#FFD24A',
      roughness: 0.35,
      metalness: 0.04,
      transparent: true,
      opacity: 0.92,
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(t.x, t.y, t.z)
    mesh.rotation.z = t.rz
    group.add(mesh)
  }
}

function disposePiece(pr: PieceRig, holder: HTMLDivElement) {
  if (pr.eyesObj) {
    const el = pr.eyesObj.element
    if (el && el.parentNode && el.parentNode !== holder) {
      try {
        holder.appendChild(el)
      } catch {
        /* React may already own the node during unmount */
      }
    }
    pr.puppet.remove(pr.eyesObj)
    pr.eyesObj = null
  }
  disposeObject(pr.body)
  const mat = pr.contact.material as THREE.MeshBasicMaterial
  mat.map?.dispose()
  mat.dispose()
  pr.contact.geometry.dispose()
  pr.root.parent?.remove(pr.root)
}

function softContactTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128)
  g.addColorStop(0, 'rgba(120, 170, 230, 0.18)')
  g.addColorStop(0.45, 'rgba(150, 190, 240, 0.06)')
  g.addColorStop(1, 'rgba(170, 200, 245, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}
