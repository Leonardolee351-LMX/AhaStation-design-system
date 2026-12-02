import gsap from 'gsap'
import * as THREE from 'three'
import type { SystemStateId } from '../rules/index.ts'
import { applyBodyPose, REST_BODY_POSE } from '../rules/bodyMotion.ts'
import {
  checkShape,
  clayMesh,
  contactBlob,
  frostPlate,
  glassMat,
  plate,
  setGroupOpacity,
  softMat,
  sparkTicks,
} from './rolePropKit.ts'

const D2R = Math.PI / 180

export function createSystemPropGroup(state: SystemStateId, side: number): THREE.Group {
  const group = new THREE.Group()
  group.name = `system-${state}`
  if (state === 'wait') group.add(ellipsis(side))
  if (state === 'success') group.add(successAccents(side))
  if (state === 'fail') group.add(failAccent(side))
  if (state === 'input') group.add(documentCard(side))
  if (state === 'process') group.add(layerStack(side))
  if (state === 'output') group.add(giftBox(side))
  if (state === 'plug' || state === 'unplug' || state === 'embed') group.add(laptop(side))
  if (state === 'arrival') group.add(arrivalBubble(side))
  return group
}

function ellipsis(side: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'ellipsis'
  for (let i = 0; i < 3; i++) {
    const dot = clayMesh(
      new THREE.SphereGeometry(side * 0.045, 20, 16),
      '#D9E4FF',
      '#B7C6F0',
      '#8E9BD0',
      side * 0.12,
    )
    dot.position.set(side * (0.48 + i * 0.13), side * 0.58, side * 0.2)
    dot.name = `dot-${i}`
    g.add(dot)
  }
  return g
}

function arrivalBubble(side: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'arrival-bubble'
  const pill = frostPlate(side * 0.5, side * 0.3, side * 0.04, side * 0.14, '#F7FAFF')
  g.add(pill)
  const avatar = new THREE.Mesh(
    new THREE.SphereGeometry(side * 0.055, 16, 12),
    softMat('#7EB0FF', { roughness: 0.36 }),
  )
  avatar.position.set(-side * 0.14, side * 0.01, side * 0.03)
  g.add(avatar)
  const lineMat = softMat('#C9D6EE', { roughness: 0.5 })
  ;[0.04, -0.04].forEach((y, i) => {
    const w = i === 0 ? 0.18 : 0.13
    const ln = new THREE.Mesh(new THREE.BoxGeometry(side * w, side * 0.022, side * 0.01), lineMat)
    ln.position.set(side * 0.06, side * y, side * 0.03)
    g.add(ln)
  })
  const tail = new THREE.Mesh(
    new THREE.SphereGeometry(side * 0.035, 10, 8),
    softMat('#F7FAFF', { roughness: 0.3, opacity: 0.9 }),
  )
  tail.position.set(-side * 0.08, -side * 0.16, side * 0.01)
  g.add(tail)
  const blob = contactBlob(side * 0.36, side * 0.14, 0.12)
  blob.position.set(0, -side * 0.18, 0)
  g.add(blob)
  g.position.set(side * 0.72, side * 0.46, side * 0.26)
  g.rotation.set(-0.08, -0.32, 0.1)
  return g
}

function successAccents(side: number): THREE.Group {
  const g = new THREE.Group()
  const ticks = sparkTicks(side, 3, '#FFD84A')
  ticks.position.set(side * 0.46, side * 0.62, side * 0.18)
  g.add(ticks)
  const check = checkShape(side * 0.16, side * 0.04, '#4ADE80')
  check.position.set(-side * 0.52, side * 0.46, side * 0.16)
  check.rotation.z = -0.15
  g.add(check)
  return g
}

function failAccent(side: number): THREE.Group {
  const g = new THREE.Group()
  const mat = softMat('#F2A0A8', { roughness: 0.38 })
  const mk = (rot: number) => {
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(side * 0.03, side * 0.16, 6, 10), mat)
    bar.rotation.z = rot
    return bar
  }
  const x = new THREE.Group()
  x.add(mk(Math.PI / 4), mk(-Math.PI / 4))
  x.position.set(side * 0.5, side * 0.56, side * 0.18)
  g.add(x)
  return g
}

function documentCard(side: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'doc-card'
  const card = frostPlate(side * 0.52, side * 0.62, side * 0.035, side * 0.08, '#F7FAFF')
  g.add(card)
  const badge = new THREE.Mesh(new THREE.CircleGeometry(side * 0.07, 24), softMat('#7EB0FF'))
  badge.position.set(-side * 0.14, side * 0.16, side * 0.024)
  g.add(badge)
  const lineMat = softMat('#D4DDF0', { roughness: 0.5 })
  ;[0.02, -0.07, -0.16, -0.24].forEach((y, i) => {
    const w = i === 1 ? 0.22 : 0.3
    const ln = new THREE.Mesh(new THREE.BoxGeometry(side * w, side * 0.028, side * 0.01), lineMat)
    ln.position.set(-side * 0.02, side * y, side * 0.024)
    g.add(ln)
  })
  g.add(contactBlob(side * 0.42, side * 0.22, 0.1))
  g.position.set(-side * 0.92, -side * 0.02, side * 0.18)
  g.rotation.set(-0.08, 0.35, -0.12)
  return g
}

function layerStack(side: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'layer-stack'
  const tones: [string, number][] = [
    ['#D9F3EE', 0.72],
    ['#D4E4FF', 0.78],
    ['#F7FAFF', 0.88],
  ]
  tones.forEach(([hex, op], i) => {
    const card = frostPlate(side * 0.7, side * 0.46, side * 0.03, side * 0.08, hex)
    ;(card.material as THREE.MeshPhysicalMaterial).opacity = op
    card.name = `layer-${i}`
    card.position.set(0, i * side * 0.07, -i * side * 0.04)
    card.rotation.z = (-8 + i * 5) * D2R
    g.add(card)
  })
  g.position.set(side * 1.05, side * 0.02, side * 0.12)
  return g
}

function giftBox(side: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'gift-box'

  const boxW = side * 0.8
  const boxH = side * 0.3
  const boxD = side * 0.54
  const bodyY = -side * 0.02
  const lidH = side * 0.055
  const lidW = boxW * 0.5
  const lidY = bodyY + boxH / 2 + lidH * 0.15

  const body = plate(boxW, boxH, boxD, side * 0.07, ['#E8EEFF', '#C9D6F8', '#A8B8E0'])
  body.name = 'box-body'
  body.position.y = bodyY
  g.add(body)

  const inner = frostPlate(boxW * 0.8, boxH * 0.16, boxD * 0.76, side * 0.05, '#F7FAFF')
  inner.position.y = bodyY + boxH * 0.22
  g.add(inner)

  const makeLid = (name: 'lid-l' | 'lid-r') => {
    const hinge = new THREE.Group()
    hinge.name = name
    const outward = name === 'lid-l' ? -1 : 1
    // Pivot at the outer left/right seam so the lid flips around the edge, not its center.
    hinge.position.set(outward * (boxW / 2), lidY, 0)
    const mesh = plate(lidW, lidH, boxD * 0.98, side * 0.05, ['#F4F7FF', '#D8E2FA', '#B7C6EA'])
    mesh.position.x = -outward * (lidW / 2)
    hinge.add(mesh)
    return hinge
  }
  g.add(makeLid('lid-l'), makeLid('lid-r'))

  const glow = new THREE.Mesh(new THREE.SphereGeometry(side * 0.34, 24, 16), glassMat('#FFE56A', 0.22))
  glow.name = 'box-glow'
  glow.position.set(0, lidY + side * 0.06, 0)
  g.add(glow)

  const sparkSpecs = [
    {
      name: 'box-sparks-0',
      start: [0.08, 0.14, 0.06],
      mid: [0.32, 0.72, 0.14],
      rest: [0.44, 0.56, 0.14],
    },
    {
      name: 'box-sparks-1',
      start: [-0.06, 0.12, 0.04],
      mid: [-0.28, 0.66, 0.1],
      rest: [-0.38, 0.48, 0.1],
    },
    {
      name: 'box-sparks-2',
      start: [0.02, 0.16, 0.08],
      mid: [0.16, 0.82, 0.16],
      rest: [0.22, 0.7, 0.16],
    },
  ]
  sparkSpecs.forEach((s) => {
    const ticks = sparkTicks(side, 3, '#FFD84A')
    ticks.name = s.name
    ticks.position.set(side * s.start[0], side * s.start[1], side * s.start[2])
    ticks.userData.mid = s.mid.map((n) => n * side)
    ticks.userData.rest = s.rest.map((n) => n * side)
    g.add(ticks)
  })

  g.add(contactBlob(side * 0.72, side * 0.42, 0.12))
  g.position.set(0, -side * 0.58, side * 0.04)
  g.userData.restY = g.position.y
  g.userData.restZ = g.position.z
  return g
}

function laptop(side: number): THREE.Group {
  const g = new THREE.Group()
  g.name = 'laptop'
  const screen = frostPlate(side * 1.15, side * 0.78, side * 0.05, side * 0.08, '#EEF3FF')
  screen.name = 'laptop-screen'
  screen.position.y = side * 0.12
  g.add(screen)
  const bezel = new THREE.Mesh(
    new THREE.PlaneGeometry(side * 1.02, side * 0.66),
    glassMat('#F8FBFF', 0.55),
  )
  bezel.position.set(0, side * 0.14, side * 0.03)
  bezel.name = 'screen-glass'
  g.add(bezel)
  const chin = plate(side * 1.15, side * 0.08, side * 0.08, side * 0.03, ['#E6ECFA', '#C9D4F0', '#AAB6D4'])
  chin.position.y = -side * 0.3
  g.add(chin)
  const base = plate(side * 1.2, side * 0.06, side * 0.7, side * 0.04, ['#E8EEFB', '#CBD6F0', '#A9B6D2'])
  base.position.set(0, -side * 0.36, side * 0.22)
  g.add(base)
  g.position.set(0, -side * 0.06, -side * 0.12)
  g.rotation.x = -0.08
  return g
}

/**
 * Play a system-state staging timeline. Moves the hero `puppet` relative
 * to scene props already parented under `sceneLayer`.
 */
export function playSystemTimeline(
  puppet: THREE.Group,
  sceneLayer: THREE.Group,
  state: SystemStateId,
  reduced: boolean,
  unit: number,
): gsap.core.Timeline {
  const tl = gsap.timeline()
  const dur = reduced ? 0 : 1
  applyBodyPose(puppet, REST_BODY_POSE)
  setGroupOpacity(sceneLayer, 1)

  const get = (name: string) => sceneLayer.getObjectByName(name)

  if (state === 'wait') {
    const dots = [0, 1, 2].map((i) => get(`dot-${i}`)).filter(Boolean) as THREE.Object3D[]
    dots.forEach((d, i) => {
      d.scale.setScalar(0.7)
      tl.to(
        d.scale,
        { x: 1.08, y: 1.08, z: 1.08, duration: reduced ? 0 : 0.55, ease: 'sine.inOut', yoyo: true, repeat: -1 },
        reduced ? 0 : i * 0.16,
      )
    })
    tl.to(
      puppet.position,
      { y: 5 * unit, duration: reduced ? 0 : 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 },
      0,
    )
    return tl
  }

  if (state === 'success') {
    tl.to(puppet.position, { y: 10 * unit, duration: 0.22 * dur, ease: 'power2.out' })
    tl.to(puppet.scale, { y: 1.04, x: 0.99, z: 0.99, duration: 0.22 * dur, ease: 'power2.out' }, '<')
    tl.to(puppet.position, { y: 0, duration: 0.2 * dur, ease: 'power2.in' })
    tl.to(puppet.scale, { y: 0.98, x: 1.015, z: 1.015, duration: 0.2 * dur, ease: 'power2.in' }, '<')
    tl.to(puppet.rotation, { x: 10 * D2R, duration: 0.14 * dur, ease: 'power2.in' })
    tl.to(puppet.rotation, { x: 0, duration: 0.2 * dur, ease: 'power2.out' })
    tl.to(puppet.scale, { x: 1, y: 1, z: 1, duration: 0.2 * dur, ease: 'power2.out' }, '<')
    return tl
  }

  if (state === 'fail') {
    tl.to(puppet.position, { y: -8 * unit, duration: 0.28 * dur, ease: 'power2.in' })
    tl.to(puppet.rotation, { x: 8 * D2R, z: -6 * D2R, duration: 0.28 * dur, ease: 'power2.in' }, '<')
    tl.to(puppet.rotation, { z: 6 * D2R, duration: 0.1 * dur, ease: 'power1.inOut' })
    tl.to(puppet.rotation, { z: -4 * D2R, duration: 0.1 * dur, ease: 'power1.inOut' })
    tl.to(puppet.rotation, { z: 0, duration: 0.16 * dur, ease: 'power2.out' })
    return tl
  }

  if (state === 'input') {
    const card = get('doc-card')
    if (card) {
      const x0 = card.position.x
      card.position.x = x0 - 48
      card.rotation.z = -0.28
      setGroupOpacity(card, 0)
      const fade = { t: 0 }
      tl.to(card.position, { x: x0, duration: 0.7 * dur, ease: 'power3.out' }, 0)
      tl.to(card.rotation, { z: -0.12, duration: 0.7 * dur, ease: 'power3.out' }, 0)
      tl.fromTo(card.scale, { x: 0.9, y: 0.9, z: 0.9 }, { x: 1, y: 1, z: 1, duration: 0.7 * dur, ease: 'power3.out' }, 0)
      tl.to(fade, { t: 1, duration: 0.45 * dur, ease: 'power2.out', onUpdate: () => setGroupOpacity(card, fade.t) }, 0)
      tl.to(card.position, { x: x0 + 6, duration: 0.35 * dur, ease: 'power2.inOut' })
    }
    tl.to(puppet.rotation, { y: -8 * D2R, duration: 0.45 * dur, ease: 'power2.out' }, 0)
    return tl
  }

  if (state === 'process') {
    const stack = get('layer-stack')
    if (stack) {
      stack.children.forEach((ch, i) => {
        const y = ch.position.y
        ch.position.y = y - 28 * unit
        setGroupOpacity(ch, 0)
        const fade = { t: 0 }
        tl.to(ch.position, { y, duration: 0.5 * dur, ease: 'power3.out' }, i * 0.12 * dur)
        tl.to(fade, { t: 1, duration: 0.4 * dur, onUpdate: () => setGroupOpacity(ch, fade.t) }, i * 0.12 * dur)
      })
    }
    tl.to(puppet.rotation, { y: 8 * D2R, duration: 0.4 * dur, ease: 'power2.out' }, 0)
    return tl
  }

  if (state === 'output') {
    const box = get('gift-box')
    const lidL = get('lid-l')
    const lidR = get('lid-r')
    const glow = get('box-glow')
    const body = get('box-body')
    const sparks = [0, 1, 2].map((i) => get(`box-sparks-${i}`)).filter(Boolean) as THREE.Object3D[]
    const pop = 0.16
    const openL = 2.35
    const openR = -2.35
    const overL = 3.2
    const overR = -3.2
    const sparkPos = (s: THREE.Object3D, key: 'mid' | 'rest') => {
      const v = s.userData[key] as number[] | undefined
      return v ? { x: v[0], y: v[1], z: v[2] } : { x: s.position.x, y: s.position.y, z: s.position.z }
    }

    const settleOutput = () => {
      applyBodyPose(puppet, { ...REST_BODY_POSE, y: 11 * unit, rx: 10 })
      if (lidL) lidL.rotation.z = openL
      if (lidR) lidR.rotation.z = openR
      if (glow) {
        glow.scale.setScalar(1)
        setGroupOpacity(glow, 0.4)
      }
      sparks.forEach((s) => {
        const rest = sparkPos(s, 'rest')
        s.position.set(rest.x, rest.y, rest.z)
        s.scale.setScalar(1)
        s.visible = true
      })
    }

    if (reduced) {
      settleOutput()
      return tl
    }

    // Packed in the box, lids closed.
    applyBodyPose(puppet, { ...REST_BODY_POSE, y: -30 * unit, sy: 0.62, sx: 0.72, sz: 0.72 })
    if (lidL) lidL.rotation.z = 0
    if (lidR) lidR.rotation.z = 0
    if (body) body.scale.set(1, 1, 1)
    if (glow) {
      glow.scale.setScalar(0.45)
      setGroupOpacity(glow, 0.18)
    }
    sparks.forEach((s) => {
      s.scale.setScalar(0.85)
      s.visible = true
    })

    // 1) Anticipation: squash + lid pressure.
    if (body) {
      tl.to(body.scale, { y: 0.9, x: 1.06, z: 1.05, duration: pop, ease: 'power4.in' }, 0)
    }
    if (box) {
      tl.to(box.position, { y: (box.userData.restY ?? box.position.y) - 4 * unit, duration: pop, ease: 'power4.in' }, 0)
    }
    if (lidL) tl.to(lidL.rotation, { z: 0.14, duration: pop, ease: 'power4.in' }, 0)
    if (lidR) tl.to(lidR.rotation, { z: -0.14, duration: pop, ease: 'power4.in' }, 0)
    tl.to(puppet.scale, { y: 0.52, x: 0.78, z: 0.78, duration: pop, ease: 'power4.in' }, 0)
    tl.to(puppet.position, { y: -34 * unit, duration: pop, ease: 'power4.in' }, 0)

    // 2) Impulse: lids pop past the open angle, box recoils, hero ejects, glow blooms, ticks fly.
    if (lidL) tl.to(lidL.rotation, { z: overL, duration: 0.28, ease: 'power4.out' }, pop)
    if (lidR) tl.to(lidR.rotation, { z: overR, duration: 0.28, ease: 'power4.out' }, pop)
    if (body) tl.to(body.scale, { y: 1.04, x: 0.96, z: 0.97, duration: 0.22, ease: 'power4.out' }, pop)
    if (box) {
      const restY = box.userData.restY ?? box.position.y
      const restZ = box.userData.restZ ?? box.position.z
      tl.to(box.position, { y: restY - 10 * unit, z: restZ - 6 * unit, duration: 0.2, ease: 'power3.out' }, pop)
    }
    tl.to(puppet.position, { y: 24 * unit, duration: 0.34, ease: 'power4.out' }, pop)
    tl.to(puppet.scale, { x: 1.04, y: 1.08, z: 1.04, duration: 0.3, ease: 'power4.out' }, pop)
    tl.to(puppet.rotation, { x: 6 * D2R, duration: 0.3, ease: 'power3.out' }, pop)
    if (glow) {
      tl.to(glow.scale, { x: 1.35, y: 1.35, z: 1.35, duration: 0.26, ease: 'power3.out' }, pop)
      const bloom = { t: 0.18 }
      tl.to(
        bloom,
        { t: 0.62, duration: 0.22, ease: 'power3.out', onUpdate: () => setGroupOpacity(glow, bloom.t) },
        pop,
      )
    }
    sparks.forEach((s, i) => {
      const mid = sparkPos(s, 'mid')
      const rest = sparkPos(s, 'rest')
      // Arc: up and out, then a hint of gravity. Do not tween scale to 0.
      tl.to(s.position, { x: mid.x, y: mid.y, z: mid.z, duration: 0.22, ease: 'power3.out' }, pop)
      tl.to(s.position, { x: rest.x, y: rest.y, z: rest.z, duration: 0.32, ease: 'power2.in' }, pop + 0.22)
      tl.to(s.rotation, { z: (i - 1) * 0.35, duration: 0.5, ease: 'power2.out' }, pop)
    })

    // 3) Massy settle: lids bounce back, box recovers, hero drops slightly and looks down.
    if (lidL) tl.to(lidL.rotation, { z: openL, duration: 0.28, ease: 'power2.out' }, pop + 0.28)
    if (lidR) tl.to(lidR.rotation, { z: openR, duration: 0.28, ease: 'power2.out' }, pop + 0.28)
    if (body) tl.to(body.scale, { x: 1, y: 1, z: 1, duration: 0.28, ease: 'power2.out' }, pop + 0.22)
    if (box) {
      const restY = box.userData.restY ?? box.position.y
      const restZ = box.userData.restZ ?? box.position.z
      tl.to(box.position, { y: restY, z: restZ, duration: 0.32, ease: 'power2.out' }, pop + 0.2)
    }
    tl.to(puppet.position, { y: 11 * unit, duration: 0.32, ease: 'power2.out' }, pop + 0.34)
    tl.to(puppet.scale, { x: 1, y: 1, z: 1, duration: 0.28, ease: 'power2.out' }, pop + 0.3)
    tl.to(puppet.rotation, { x: 10 * D2R, duration: 0.28, ease: 'power2.out' }, pop + 0.3)
    if (glow) {
      tl.to(glow.scale, { x: 1, y: 1, z: 1, duration: 0.32, ease: 'power2.out' }, pop + 0.26)
      const restGlow = { t: 0.62 }
      tl.to(
        restGlow,
        { t: 0.4, duration: 0.3, ease: 'power2.out', onUpdate: () => setGroupOpacity(glow, restGlow.t) },
        pop + 0.26,
      )
    }
    return tl
  }

  if (state === 'arrival') {
    const bubble = get('arrival-bubble')
    if (bubble) {
      const x0 = bubble.position.x
      const y0 = bubble.position.y
      if (reduced) {
        bubble.position.set(x0, y0, bubble.position.z)
        bubble.scale.setScalar(1)
        setGroupOpacity(bubble, 1)
      } else {
        bubble.position.set(x0 + 36 * unit, y0 + 18 * unit, bubble.position.z)
        bubble.scale.setScalar(0.62)
        setGroupOpacity(bubble, 0)
        const fade = { t: 0 }
        tl.to(bubble.position, { x: x0, y: y0, duration: 0.4, ease: 'power3.out' }, 0)
        tl.to(bubble.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: 'power3.out' }, 0)
        tl.to(fade, { t: 1, duration: 0.28, ease: 'power2.out', onUpdate: () => setGroupOpacity(bubble, fade.t) }, 0)
      }
    }
    tl.to(
      puppet.rotation,
      { y: 10 * D2R, z: -4 * D2R, duration: reduced ? 0 : 0.4, ease: 'power2.out' },
      0,
    )
    tl.to(puppet.position, { y: 7 * unit, duration: reduced ? 0 : 0.4, ease: 'power2.out' }, 0)
    return tl
  }

  if (state === 'review') {
    tl.to(puppet.rotation, { y: 8 * D2R, x: 3 * D2R, duration: reduced ? 0 : 0.42, ease: 'power2.out' }, 0)
    tl.to(puppet.position, { y: -3 * unit, duration: reduced ? 0 : 0.42, ease: 'power2.out' }, 0)
    return tl
  }

  // Shared laptop dock geometry. Screen center is slightly above group origin.
  const dock = { x: 0, y: 6 * unit, z: 8 * unit, sx: 0.55, sy: 0.55, sz: 0.55 }
  const free = { x: 0, y: 0, z: 36 * unit, sx: 1, sy: 1, sz: 1 }

  if (state === 'embed' || state === 'plug') {
    const from = state === 'embed' ? { x: 0, y: -12 * unit, z: 8 * unit, sx: 0.45, sy: 0.45, sz: 0.45 } : free
    puppet.position.set(from.x, from.y, from.z)
    puppet.scale.set(from.sx, from.sy, from.sz)
    tl.to(puppet.position, { x: dock.x, y: dock.y, z: dock.z, duration: 0.7 * dur, ease: 'power3.out' })
    tl.to(puppet.scale, { x: dock.sx, y: dock.sy, z: dock.sz, duration: 0.7 * dur, ease: 'power3.out' }, '<')
    return tl
  }

  if (state === 'unplug') {
    puppet.position.set(dock.x, dock.y, dock.z)
    puppet.scale.set(dock.sx, dock.sy, dock.sz)
    tl.to(puppet.position, { x: 8 * unit, y: 10 * unit, z: 48 * unit, duration: 0.55 * dur, ease: 'power2.inOut' })
    tl.to(puppet.scale, { x: 0.9, y: 0.9, z: 0.9, duration: 0.55 * dur, ease: 'power2.inOut' }, '<')
    tl.to(puppet.position, { x: 16 * unit, y: 4 * unit, z: 52 * unit, duration: 0.35 * dur, ease: 'power3.out' })
    tl.to(puppet.scale, { x: 1, y: 1, z: 1, duration: 0.35 * dur, ease: 'power3.out' }, '<')
    return tl
  }

  return tl
}
