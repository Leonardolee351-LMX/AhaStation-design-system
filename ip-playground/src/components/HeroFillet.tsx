import { useEffect, useLayoutEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import gsap from 'gsap'
import * as THREE from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js'
import {
  DEFAULT_EDGES,
  DEFAULT_EYES,
  GEOMETRY,
  HERO_FILLET,
  amountsFromEdges,
  heroBodyPaint,
  lightVector,
  puzzleLayoutFromAmounts,
  sampleHeroContour,
  type AgentStateId,
  type EdgeAmountMap,
  type EdgeMap,
  type EmotionId,
  type EyeParams,
  type HeroBodyPaint,
  type LightParams,
  type SystemStateId,
} from '../rules/index.ts'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.ts'
import { DEFAULT_LIGHT, PuzzleAgent } from './PuzzleAgent.tsx'
import {
  buildHeroFilletSolid,
  clayMaterial,
  disposeObject,
  isHeroFilletGeometry,
  paintHeroBody,
  updateHeroFilletSolid,
} from './filletedSolid.ts'
import { createEmotionPropGroup, createRolePropGroup, playEmotionAccentMotion } from './HeroRoleProps.ts'
import { setGroupOpacity } from './rolePropKit.ts'
import { createSystemPropGroup, playSystemTimeline } from './systemProps.ts'
import { applyBodyPose, playExpressionBodyMotion, REST_BODY_POSE } from '../rules/bodyMotion.ts'

export type HeroFilletProps = {
  width?: number
  height?: number
  size?: number
  heroRole?: AgentStateId
  emotion?: EmotionId | 'custom'
  edges?: EdgeMap
  eyes?: EyeParams
  blink?: number
  light?: LightParams
  /** 1 at rest; <1 is a brief face squash on expression change. */
  settle?: number
  /** Off-body role accessory. Off for the official default hero. */
  showProp?: boolean
  rotationX?: number
  rotationY?: number
  rotationZ?: number
  fov?: number
  className?: string
  style?: CSSProperties
  label?: string
  /** When set, the hero stages a system-state demo (scene props + motion). */
  systemState?: SystemStateId
  /** Bump to replay the current system-state timeline. */
  playKey?: number
  /** Bump to replay the current expression body motion. */
  bodyPlayKey?: number
  /** Optional vertex-color recipe; overrides the role default. */
  bodyPaint?: HeroBodyPaint
}

type Rig = {
  webgl: THREE.WebGLRenderer
  css: CSS3DRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  group: THREE.Group
  puppet: THREE.Group
  body: THREE.Group
  props: THREE.Group
  sceneLayer: THREE.Group
  roleLayer: THREE.Group
  emotionLayer: THREE.Group
  bodyMesh: THREE.Mesh | null
  eyesObj: CSS3DObject
  key: THREE.DirectionalLight
  fill: THREE.DirectionalLight
  hemi: THREE.HemisphereLight
  amb: THREE.AmbientLight
  contact: THREE.Mesh
  raf: number
  tweens: gsap.core.Tween[]
  motionTl: gsap.core.Timeline | null
  systemTl: gsap.core.Timeline | null
}

/**
 * Main-agent view: filleted pancake + off-body 3D prop layers, under one
 * XYZ orbit. Eyes stay the graphic SVG pair on the front cap (CSS3D).
 * Edge forms, body paint, and prop groups tween instead of popping.
 */
export function HeroFillet({
  width = 520,
  height = 520,
  size = 440,
  heroRole = 'default',
  emotion = 'look',
  edges = DEFAULT_EDGES,
  eyes = DEFAULT_EYES,
  blink = 1,
  light = DEFAULT_LIGHT,
  settle = 1,
  showProp = false,
  rotationX = 0,
  rotationY = 0,
  rotationZ = 0,
  fov = 32,
  className,
  style,
  label = '主 Agent',
  systemState,
  playKey = 0,
  bodyPlayKey = 0,
  bodyPaint,
}: HeroFilletProps) {
  const reduced = usePrefersReducedMotion()
  const webglHostRef = useRef<HTMLDivElement>(null)
  const cssHostRef = useRef<HTMLDivElement>(null)
  const holderRef = useRef<HTMLDivElement>(null)
  const eyesRef = useRef<HTMLDivElement>(null)
  const rigRef = useRef<Rig | null>(null)
  const morphRef = useRef({
    top: 1,
    right: 1,
    bottom: 0,
    left: -1,
    paintMix: 1,
  })
  const paintFromRef = useRef<HeroBodyPaint>('official')
  const paintToRef = useRef<HeroBodyPaint>('official')
  const mountedRef = useRef(false)
  const propsRef = useRef({
    width,
    height,
    size,
    fov,
    rotationX,
    rotationY,
    rotationZ,
    edges,
    heroRole,
    emotion,
    showProp,
    light,
    settle,
    reduced,
    systemState,
    playKey,
    bodyPlayKey,
    bodyPaint,
  })
  propsRef.current = {
    width,
    height,
    size,
    fov,
    rotationX,
    rotationY,
    rotationZ,
    edges,
    heroRole,
    emotion,
    showProp,
    light,
    settle,
    reduced,
    systemState,
    playKey,
    bodyPlayKey,
    bodyPaint,
  }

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
    webgl.toneMapping = THREE.NoToneMapping
    webglHost.appendChild(webgl.domElement)
    Object.assign(webgl.domElement.style, { width: `${w}px`, height: `${h}px`, display: 'block' })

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
    const puppet = new THREE.Group()
    const body = new THREE.Group()
    const props = new THREE.Group()
    const sceneLayer = new THREE.Group()
    const roleLayer = new THREE.Group()
    const emotionLayer = new THREE.Group()
    roleLayer.name = 'role-layer'
    emotionLayer.name = 'emotion-layer'
    props.add(roleLayer)
    props.add(emotionLayer)
    puppet.add(body)
    puppet.add(props)
    group.add(puppet)
    group.add(sceneLayer)

    const eyesObj = new CSS3DObject(eyesEl)
    puppet.add(eyesObj)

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

    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: softContactTexture(),
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }),
    )
    contact.rotation.x = -Math.PI / 2
    contact.position.y = -1
    scene.add(contact)

    const rig: Rig = {
      webgl,
      css,
      scene,
      camera,
      group,
      puppet,
      body,
      props,
      sceneLayer,
      roleLayer,
      emotionLayer,
      bodyMesh: null,
      eyesObj,
      key,
      fill,
      hemi,
      amb,
      contact,
      raf: 0,
      tweens: [],
      motionTl: null,
      systemTl: null,
    }
    rigRef.current = rig

    const tick = (t: number) => {
      const r = rigRef.current
      if (!r) return
      const p = propsRef.current
      if (!p.reduced) {
        const bob = Math.sin(t * 0.0016) * 1.2
        r.props.position.y = bob
      } else {
        r.props.position.y = 0
      }
      const s = p.settle
      const squash = 1 - s
      r.eyesObj.scale.set(1 + squash * 0.05, 1 - squash * 0.075, 1)
      r.webgl.render(r.scene, r.camera)
      r.css.render(r.scene, r.camera)
      r.raf = requestAnimationFrame(tick)
    }
    rig.raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rig.raf)
      rig.tweens.forEach((tw) => tw.kill())
      rig.motionTl?.kill()
      rig.systemTl?.kill()
      gsap.killTweensOf(morphRef.current)
      disposeObject(body)
      disposeObject(props)
      disposeObject(sceneLayer)
      group.remove(eyesObj)
      contact.geometry.dispose()
      ;(contact.material as THREE.MeshBasicMaterial).map?.dispose()
      ;(contact.material as THREE.Material).dispose()
      if (eyesEl.parentNode !== holder) holder.appendChild(eyesEl)
      webgl.dispose()
      if (webgl.domElement.parentNode === webglHost) webglHost.removeChild(webgl.domElement)
      if (css.domElement.parentNode === cssHost) cssHost.removeChild(css.domElement)
      rigRef.current = null
      mountedRef.current = false
    }
  }, [width, height, fov])

  const edgeKey = `${edges.top}-${edges.right}-${edges.bottom}-${edges.left}`

  useEffect(() => {
    const rig = rigRef.current
    if (!rig) return
    const p = propsRef.current
    const targetAmt = amountsFromEdges(p.edges)
    const targetPaint = p.bodyPaint ?? heroBodyPaint(p.heroRole)
    const first = !mountedRef.current
    const instant = first || p.reduced

    const apply = () => rebuildBody(rig, p.size, morphRef.current, paintFromRef.current, paintToRef.current)

    if (instant) {
      gsap.killTweensOf(morphRef.current)
      morphRef.current.top = targetAmt.top
      morphRef.current.right = targetAmt.right
      morphRef.current.bottom = targetAmt.bottom
      morphRef.current.left = targetAmt.left
      morphRef.current.paintMix = 1
      paintFromRef.current = targetPaint
      paintToRef.current = targetPaint
      apply()
      mountedRef.current = true
      return
    }

    const edgeChanged =
      Math.abs(morphRef.current.top - targetAmt.top) > 0.001 ||
      Math.abs(morphRef.current.right - targetAmt.right) > 0.001 ||
      Math.abs(morphRef.current.bottom - targetAmt.bottom) > 0.001 ||
      Math.abs(morphRef.current.left - targetAmt.left) > 0.001
    const paintChanged = paintToRef.current !== targetPaint

    if (!edgeChanged && !paintChanged) {
      apply()
      return
    }

    if (paintChanged) {
      paintFromRef.current = paintToRef.current
      paintToRef.current = targetPaint
      morphRef.current.paintMix = 0
    }

    gsap.killTweensOf(morphRef.current)
    const tw = gsap.to(morphRef.current, {
      top: targetAmt.top,
      right: targetAmt.right,
      bottom: targetAmt.bottom,
      left: targetAmt.left,
      paintMix: 1,
      duration: 0.5,
      ease: 'power2.inOut',
      onUpdate: apply,
      onComplete: () => {
        paintFromRef.current = paintToRef.current
        morphRef.current.paintMix = 1
        apply()
      },
    })
    rig.tweens.push(tw)
    return () => {
      tw.kill()
    }
  }, [size, edgeKey, heroRole, bodyPaint])

  useEffect(() => {
    const rig = rigRef.current
    if (!rig) return
    const p = propsRef.current
    const layout = puzzleLayoutFromAmounts(amountsFromEdges(p.edges), GEOMETRY.side, 'hero')
    const px = p.size / layout.viewSize
    const incoming = createRolePropGroup(p.heroRole, layout.side, { showProp: p.showProp })
    const first = !rig.roleLayer.userData.ready
    swapPropLayer(rig.roleLayer, incoming, px, p.reduced || first, rig)
    rig.roleLayer.userData.ready = true
  }, [size, heroRole, showProp])

  useEffect(() => {
    const rig = rigRef.current
    if (!rig) return
    const p = propsRef.current
    const layout = puzzleLayoutFromAmounts(amountsFromEdges(p.edges), GEOMETRY.side, 'hero')
    const px = p.size / layout.viewSize
    const incoming = createEmotionPropGroup(p.emotion, layout.side)
    const first = !rig.emotionLayer.userData.ready
    swapPropLayer(rig.emotionLayer, incoming, px, p.reduced || first, rig)
    const loop = playEmotionAccentMotion(incoming, p.reduced)
    if (loop) incoming.userData.loops = loop
    rig.emotionLayer.userData.ready = true
  }, [size, emotion])

  useEffect(() => {
    const rig = rigRef.current
    if (!rig) return
    const p = propsRef.current
    const { light: lgt, rotationX: rx, rotationY: ry, rotationZ: rz, width: w, height: h, fov: f } = p

    rig.camera.fov = f
    rig.camera.aspect = w / h
    const vFov = (f * Math.PI) / 180
    rig.camera.position.z = h / 2 / Math.tan(vFov / 2)
    rig.camera.updateProjectionMatrix()
    rig.webgl.setSize(w, h)
    rig.css.setSize(w, h)

    const intens = lgt.intensity
    const lv = lightVector(lgt.angle)
    rig.key.position.set(lv.x * 1.6, -lv.y * 1.6, 1.4)
    rig.key.intensity = 0.55 + 0.5 * intens
    rig.fill.intensity = 0.28 + 0.24 * intens
    rig.hemi.intensity = 0.78 + 0.28 * intens
    rig.amb.intensity = 0.98 + 0.28 * intens

    rig.group.rotation.set((rx * Math.PI) / 180, (ry * Math.PI) / 180, (rz * Math.PI) / 180)
  }, [width, height, fov, light.angle, light.intensity, rotationX, rotationY, rotationZ])

  useEffect(() => {
    const rig = rigRef.current
    if (!rig) return
    const p = propsRef.current
    rig.motionTl?.kill()
    rig.motionTl = null
    if (p.systemState) return
    const layout = puzzleLayoutFromAmounts(amountsFromEdges(p.edges), GEOMETRY.side, 'hero')
    const px = p.size / layout.viewSize
    rig.motionTl = playExpressionBodyMotion(rig.puppet, p.emotion, p.reduced, px)
  }, [emotion, bodyPlayKey, systemState, size])

  useEffect(() => {
    const rig = rigRef.current
    if (!rig) return
    const p = propsRef.current
    rig.systemTl?.kill()
    rig.systemTl = null
    disposeObject(rig.sceneLayer)
    if (!p.systemState) {
      applyBodyPose(rig.puppet, REST_BODY_POSE)
      return
    }
    const layout = puzzleLayoutFromAmounts(amountsFromEdges(p.edges), GEOMETRY.side, 'hero')
    const px = p.size / layout.viewSize
    rig.sceneLayer.scale.setScalar(px)
    const incoming = createSystemPropGroup(p.systemState, layout.side)
    rig.sceneLayer.add(incoming)
    rig.motionTl?.kill()
    rig.motionTl = null
    applyBodyPose(rig.puppet, REST_BODY_POSE)
    rig.systemTl = playSystemTimeline(rig.puppet, incoming, p.systemState, p.reduced, px)
  }, [systemState, playKey, size])

  return (
    <div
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
            role="collaborate"
            profile="hero"
            edges={edges}
            eyes={eyes}
            blink={blink}
            light={light}
            showGround={false}
            parts="eyes"
            glasses={heroRole === 'planning'}
            label={label}
          />
        </div>
      </div>
    </div>
  )
}

function rebuildBody(
  rig: Rig,
  size: number,
  morph: EdgeAmountMap & { paintMix: number },
  fromPaint: HeroBodyPaint,
  toPaint: HeroBodyPaint,
) {
  const amounts: EdgeAmountMap = {
    top: morph.top,
    right: morph.right,
    bottom: morph.bottom,
    left: morph.left,
  }
  const layout = puzzleLayoutFromAmounts(amounts, GEOMETRY.side, 'hero')
  const px = size / layout.viewSize
  const frontZ = (HERO_FILLET.depth / 2 + HERO_FILLET.radius) * px
  const contour = sampleHeroContour(amounts, layout.side)

  if (rig.bodyMesh && isHeroFilletGeometry(rig.bodyMesh.geometry)) {
    const ok = updateHeroFilletSolid(rig.bodyMesh.geometry, contour)
    if (!ok) {
      const geo = buildHeroFilletSolid(contour)
      paintHeroBody(geo, layout.side, toPaint, fromPaint, morph.paintMix)
      const prev = rig.bodyMesh.geometry
      rig.bodyMesh.geometry = geo
      prev.dispose()
    } else {
      paintHeroBody(rig.bodyMesh.geometry, layout.side, toPaint, fromPaint, morph.paintMix)
    }
  } else {
    if (rig.bodyMesh) {
      rig.bodyMesh.geometry.dispose()
      rig.body.remove(rig.bodyMesh)
      rig.bodyMesh = null
    }
    const geo = buildHeroFilletSolid(contour)
    paintHeroBody(geo, layout.side, toPaint, fromPaint, morph.paintMix)
    const mesh = new THREE.Mesh(geo, clayMaterial())
    rig.body.add(mesh)
    rig.bodyMesh = mesh
  }
  rig.bodyMesh.scale.setScalar(px)
  rig.eyesObj.position.set(0, 0, frontZ + 1.2)

  const half = layout.side * px * 0.62
  rig.contact.scale.set(half * 2.28, half * 1.15, 1)
  rig.contact.position.set(0, -half * 0.85, 0)
}

function swapPropLayer(
  layer: THREE.Group,
  incoming: THREE.Group,
  px: number,
  instant: boolean,
  rig: Rig,
) {
  const outgoing = [...layer.children]
  if (instant) {
    outgoing.forEach((obj) => disposeNode(obj))
    incoming.scale.setScalar(px)
    incoming.position.y = 0
    setGroupOpacity(incoming, 1)
    layer.add(incoming)
    return
  }

  incoming.scale.setScalar(px * 0.78)
  incoming.position.y = 7
  setGroupOpacity(incoming, 0)
  layer.add(incoming)

  outgoing.forEach((obj) => {
    const start = obj.scale.x || px
    const proxy = { t: 1, s: start, y: obj.position.y }
    const tw = gsap.to(proxy, {
      t: 0,
      s: px * 0.72,
      y: obj.position.y - 5,
      duration: 0.28,
      ease: 'power2.in',
      overwrite: 'auto',
      onUpdate: () => {
        obj.scale.setScalar(proxy.s)
        obj.position.y = proxy.y
        setGroupOpacity(obj, proxy.t)
      },
      onComplete: () => disposeNode(obj),
    })
    rig.tweens.push(tw)
  })

  const proxyIn = { t: 0, s: px * 0.78, y: 7 }
  const twIn = gsap.to(proxyIn, {
    t: 1,
    s: px,
    y: 0,
    duration: 0.42,
    delay: outgoing.length ? 0.1 : 0.02,
    ease: 'power3.out',
    overwrite: 'auto',
    onUpdate: () => {
      incoming.scale.setScalar(proxyIn.s)
      incoming.position.y = proxyIn.y
      setGroupOpacity(incoming, proxyIn.t)
    },
  })
  rig.tweens.push(twIn)
}

function disposeNode(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const loops = child.userData?.loops as { kill?: () => void } | undefined
    loops?.kill?.()
    if (child.userData) child.userData.loops = null
    const mesh = child as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.geometry?.dispose()
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const m of mats) {
      if (!m) continue
      const anyM = m as THREE.MeshBasicMaterial
      anyM.map?.dispose()
      m.dispose()
    }
  })
  obj.parent?.remove(obj)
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
