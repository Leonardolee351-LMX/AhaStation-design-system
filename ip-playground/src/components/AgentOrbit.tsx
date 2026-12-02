import { useEffect, useLayoutEffect, useRef } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import * as THREE from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js'

export type AgentOrbitProps = {
  width?: number
  height?: number
  /** Degrees. Three.js object rotation (XYZ). */
  rotationX?: number
  rotationY?: number
  rotationZ?: number
  /** Perspective camera vertical FOV. Lower = gentler 2.5D foreshortening. */
  fov?: number
  className?: string
  style?: CSSProperties
  children: ReactNode
}

/**
 * Three.js CSS3D rig around the existing rule-driven PuzzleAgent view.
 * Rotates the live SVG character (not a poster texture, not a rebuilt mesh).
 */
export function AgentOrbit({
  width = 520,
  height = 520,
  rotationX = 0,
  rotationY = 0,
  rotationZ = 0,
  fov = 32,
  className,
  style,
  children,
}: AgentOrbitProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const holderRef = useRef<HTMLDivElement>(null)
  const rigRef = useRef<{
    renderer: CSS3DRenderer
    scene: THREE.Scene
    camera: THREE.PerspectiveCamera
    object: CSS3DObject
  } | null>(null)
  const rotRef = useRef({ rotationX, rotationY, rotationZ, fov, width, height })
  rotRef.current = { rotationX, rotationY, rotationZ, fov, width, height }

  useLayoutEffect(() => {
    const host = hostRef.current
    const content = contentRef.current
    const holder = holderRef.current
    if (!host || !content || !holder) return

    const { fov: startFov, width: w, height: h } = rotRef.current
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(startFov, w / h, 1, 5000)
    const vFov = (startFov * Math.PI) / 180
    camera.position.z = h / 2 / Math.tan(vFov / 2)

    const renderer = new CSS3DRenderer()
    renderer.setSize(w, h)
    const el = renderer.domElement
    el.style.width = `${w}px`
    el.style.height = `${h}px`
    el.style.overflow = 'visible'
    host.appendChild(el)

    const object = new CSS3DObject(content)
    scene.add(object)
    rigRef.current = { renderer, scene, camera, object }

    const draw = () => {
      const r = rotRef.current
      object.rotation.set(
        (r.rotationX * Math.PI) / 180,
        (r.rotationY * Math.PI) / 180,
        (r.rotationZ * Math.PI) / 180,
      )
      renderer.render(scene, camera)
    }
    draw()

    return () => {
      scene.remove(object)
      if (content.parentNode !== holder) holder.appendChild(content)
      if (el.parentNode === host) host.removeChild(el)
      rigRef.current = null
    }
  }, [width, height, fov])

  useEffect(() => {
    const rig = rigRef.current
    if (!rig) return
    rig.camera.fov = fov
    rig.camera.aspect = width / height
    const vFov = (fov * Math.PI) / 180
    rig.camera.position.z = height / 2 / Math.tan(vFov / 2)
    rig.camera.updateProjectionMatrix()
    rig.renderer.setSize(width, height)
    rig.object.rotation.set(
      (rotationX * Math.PI) / 180,
      (rotationY * Math.PI) / 180,
      (rotationZ * Math.PI) / 180,
    )
    rig.renderer.render(rig.scene, rig.camera)
  }, [rotationX, rotationY, rotationZ, fov, width, height])

  return (
    <div
      className={className}
      style={{
        width,
        height,
        position: 'relative',
        overflow: 'visible',
        ...style,
      }}
    >
      <div ref={hostRef} style={{ width, height, overflow: 'visible' }} />
      <div ref={holderRef} style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, overflow: 'visible' }}>
        <div
          ref={contentRef}
          style={{
            width,
            height,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
