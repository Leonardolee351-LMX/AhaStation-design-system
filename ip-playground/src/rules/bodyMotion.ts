import gsap from 'gsap'
import type { EmotionId } from './types.ts'

export type BodyPose = {
  x: number
  y: number
  z: number
  rx: number
  ry: number
  rz: number
  sx: number
  sy: number
  sz: number
}

export const REST_BODY_POSE: BodyPose = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  sx: 1,
  sy: 1,
  sz: 1,
}

const D2R = Math.PI / 180

export type MotionTarget = {
  position: { x: number; y: number; z: number }
  rotation: { x: number; y: number; z: number }
  scale: { x: number; y: number; z: number }
}

export function applyBodyPose(target: MotionTarget, pose: BodyPose) {
  target.position.x = pose.x
  target.position.y = pose.y
  target.position.z = pose.z
  target.rotation.x = pose.rx * D2R
  target.rotation.y = pose.ry * D2R
  target.rotation.z = pose.rz * D2R
  target.scale.x = pose.sx
  target.scale.y = pose.sy
  target.scale.z = pose.sz
}

function addPoseStep(
  tl: gsap.core.Timeline,
  target: MotionTarget,
  pose: Partial<BodyPose>,
  duration: number,
  ease: string,
  extras?: object,
) {
  const at = tl.duration()
  const pos: Record<string, number> = {}
  const rot: Record<string, number> = {}
  const scl: Record<string, number> = {}
  if (pose.x !== undefined) pos.x = pose.x
  if (pose.y !== undefined) pos.y = pose.y
  if (pose.z !== undefined) pos.z = pose.z
  if (pose.rx !== undefined) rot.x = pose.rx * D2R
  if (pose.ry !== undefined) rot.y = pose.ry * D2R
  if (pose.rz !== undefined) rot.z = pose.rz * D2R
  if (pose.sx !== undefined) scl.x = pose.sx
  if (pose.sy !== undefined) scl.y = pose.sy
  if (pose.sz !== undefined) scl.z = pose.sz
  const shared = { duration, ease, ...extras }
  if (Object.keys(pos).length) tl.to(target.position, { ...pos, ...shared }, at)
  if (Object.keys(rot).length) tl.to(target.rotation, { ...rot, ...shared }, at)
  if (Object.keys(scl).length) tl.to(target.scale, { ...scl, ...shared }, at)
}

/**
 * Short official-looking body motion for an expression change.
 * 休息 and 思考 leave a gentle loop; everything else is a one-shot.
 */
export function playExpressionBodyMotion(
  target: MotionTarget,
  emotion: EmotionId | 'custom',
  reduced: boolean,
  unit = 1,
): gsap.core.Timeline {
  const tl = gsap.timeline()
  applyBodyPose(target, REST_BODY_POSE)
  if (reduced || emotion === 'custom' || emotion === 'look') return tl

  const step = (pose: Partial<BodyPose>, duration: number, ease: string, extras?: object) =>
    addPoseStep(tl, target, pose, duration, ease, extras)

  if (emotion === 'focus') {
    step({ z: 7 * unit, rx: 7, y: 2 * unit }, 0.42, 'power2.out')
    return tl
  }
  if (emotion === 'happy') {
    step({ y: 11 * unit, sy: 1.03, sx: 0.99, sz: 0.99 }, 0.2, 'power2.out')
    step({ y: 0, sy: 0.98, sx: 1.015, sz: 1.015 }, 0.18, 'power2.in')
    step({ y: 4 * unit, sy: 1.01, sx: 0.995, sz: 0.995 }, 0.14, 'power1.out')
    step({ y: 0, sy: 1, sx: 1, sz: 1 }, 0.16, 'power2.out')
    return tl
  }
  if (emotion === 'inspire') {
    step({ y: 14 * unit, z: 2 * unit, sy: 1.03, sx: 0.99, sz: 0.99 }, 0.4, 'power2.out')
    step({ y: 7 * unit, sy: 1.01, sx: 0.995, sz: 0.995 }, 0.28, 'power2.inOut')
    return tl
  }
  if (emotion === 'rest') {
    step({ y: -8 * unit, rx: 4, sy: 0.975, sx: 1.015, sz: 1.015 }, 0.5, 'power2.out')
    step({ y: -4 * unit, sy: 0.99, sx: 1.005, sz: 1.005 }, 1.9, 'sine.inOut', { yoyo: true, repeat: -1 })
    return tl
  }
  if (emotion === 'think') {
    step({ rz: 7, rx: 3, y: 2 * unit }, 0.45, 'power2.out')
    step({ rz: 3, rx: 2 }, 1.7, 'sine.inOut', { yoyo: true, repeat: -1 })
    return tl
  }
  if (emotion === 'discover') {
    step({ y: 11 * unit, x: 5 * unit, rz: -5, z: 3 * unit }, 0.4, 'power2.out')
    step({ y: 7 * unit, x: 3 * unit, rz: -3 }, 0.28, 'power2.inOut')
    return tl
  }
  if (emotion === 'done') {
    step({ rx: 11, y: -3 * unit }, 0.18, 'power2.in')
    step({ rx: -3, y: 3 * unit }, 0.16, 'power2.out')
    step({ rx: 0, y: 0 }, 0.22, 'power2.out')
    return tl
  }
  if (emotion === 'like') {
    step({ sy: 0.93, sx: 1.04, sz: 1.02, y: -5 * unit, x: 3 * unit, rz: -3 }, 0.22, 'power2.in')
    step({ sy: 1.02, sx: 0.99, sz: 0.99, y: 4 * unit, x: 1 * unit, rz: -1 }, 0.22, 'power2.out')
    step({ sy: 1, sx: 1, sz: 1, y: 0, x: 0, rz: 0 }, 0.24, 'power2.out')
    return tl
  }
  if (emotion === 'review') {
    step({ y: -3 * unit, rx: 3, ry: 6, sy: 0.985, sx: 1.01, sz: 1.01 }, 0.42, 'power2.out')
    return tl
  }
  return tl
}

export { addPoseStep }
