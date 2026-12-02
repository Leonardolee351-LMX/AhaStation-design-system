import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import {
  GAZE_BLEND,
  clamp01,
  clampUnit,
  gazeFromBlend,
} from '../rules/index.ts'
import type { EyeParams, EyeShape, FaceStyle, LightParams } from '../rules/index.ts'
import { DEFAULT_LIGHT } from '../components/PuzzleAgent.tsx'
import { usePrefersReducedMotion } from './usePrefersReducedMotion.ts'

export type TweenedAgent = {
  eyes: EyeParams
  blink: number
  light: LightParams
  /** 0–1 progress of the last state tween. */
  progress: number
  /** 1 at rest; briefly dips on a face-style change for a squash/settle. */
  settle: number
  seek: (progress: number) => void
  rootRef: RefObject<HTMLDivElement | null>
}

type Target = {
  eyes: EyeParams
  light?: LightParams
}

/**
 * GSAP drives a numeric proxy toward the target expression / light.
 * Transitions are interruptible (overwrite: "auto") and seekable.
 * Blink is a separate multiplier so it never fights the expression tween.
 */
export function useTweenedAgent(
  target: Target,
  opts?: { duration?: number; breath?: number; pauseIdle?: boolean; layoutKey?: string | number },
): TweenedAgent {
  const reduced = usePrefersReducedMotion()
  const duration = reduced ? 0 : (opts?.duration ?? 0.48)
  const breathAmp = opts?.breath ?? 0.7
  const pauseIdle = opts?.pauseIdle ?? false
  const rootRef = useRef<HTMLDivElement>(null)
  const breathAmpRef = useRef(breathAmp)
  breathAmpRef.current = breathAmp

  const light = target.light ?? DEFAULT_LIGHT
  const shapeRef = useRef<EyeShape>(target.eyes.eyeShape ?? 'round')
  shapeRef.current = target.eyes.eyeShape ?? 'round'
  const faceRef = useRef<FaceStyle>(target.eyes.faceStyle ?? 'look')
  faceRef.current = target.eyes.faceStyle ?? 'look'

  const proxy = useRef({
    pupilX: target.eyes.pupilX,
    pupilY: target.eyes.pupilY,
    openness: target.eyes.openness,
    gaze: GAZE_BLEND[target.eyes.gaze],
    angle: light.angle,
    intensity: light.intensity,
    blink: 1,
    settle: 1,
  })

  const [snap, setSnap] = useState(() => readState(proxy.current, shapeRef.current, faceRef.current))
  const [progress, setProgress] = useState(1)
  const tweenRef = useRef<gsap.core.Tween | null>(null)

  const deps = [
    target.eyes.pupilX,
    target.eyes.pupilY,
    target.eyes.openness,
    target.eyes.gaze,
    target.eyes.eyeShape,
    target.eyes.faceStyle,
    light.angle,
    light.intensity,
    duration,
  ]

  useGSAP(
    () => {
      const p = proxy.current
      const nextFace = target.eyes.faceStyle ?? 'look'
      const faceChanged = faceRef.current !== nextFace
      const restInvolved = nextFace === 'rest' || faceRef.current === 'rest'
      if (restInvolved) faceRef.current = nextFace
      shapeRef.current = target.eyes.eyeShape ?? 'round'
      const snapNow = () => setSnap(readState(p, shapeRef.current, faceRef.current))
      snapNow()
      const tween = gsap.to(p, {
        pupilX: target.eyes.pupilX,
        pupilY: target.eyes.pupilY,
        openness: target.eyes.openness,
        gaze: GAZE_BLEND[target.eyes.gaze],
        angle: light.angle,
        intensity: light.intensity,
        duration,
        ease: 'power3.out',
        overwrite: 'auto',
        onUpdate() {
          snapNow()
          setProgress(this.progress())
        },
        onComplete: () => {
          faceRef.current = nextFace
          p.settle = 1
          snapNow()
          setProgress(1)
        },
      })
      tweenRef.current = tween

      gsap.killTweensOf(p, 'settle')
      if (faceChanged && duration > 0) {
        const down = Math.min(0.11, Math.max(0.08, duration * 0.24))
        const up = Math.min(0.28, Math.max(0.2, duration * 0.55))
        gsap.fromTo(
          p,
          { settle: 1 },
          {
            settle: 0.88,
            duration: down,
            ease: 'power2.in',
            onUpdate: snapNow,
            onComplete: () => {
              faceRef.current = nextFace
              snapNow()
              gsap.to(p, {
                settle: 1,
                duration: up,
                ease: 'power3.out',
                onUpdate: snapNow,
              })
            },
          },
        )
      } else {
        faceRef.current = nextFace
        p.settle = 1
        snapNow()
      }
    },
    { scope: rootRef, dependencies: deps, revertOnUpdate: false },
  )

  useGSAP(
    () => {
      const wrap = rootRef.current
      if (!wrap) return

      const mm = gsap.matchMedia()
      mm.add(
        {
          reduce: '(prefers-reduced-motion: reduce)',
          motion: '(prefers-reduced-motion: no-preference)',
        },
        (context) => {
          const reduce = context.conditions?.reduce || pauseIdle
          if (reduce) {
            gsap.set(wrap, { y: 0, scale: 1 })
            proxy.current.blink = 1
            setSnap(readState(proxy.current, shapeRef.current, faceRef.current))
            return
          }

          const breath = { t: 0 }
          gsap.to(breath, {
            t: 1,
            duration: 2.55,
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
            onUpdate: () => {
              const a = breathAmpRef.current
              gsap.set(wrap, {
                y: -4.2 * a * breath.t,
                scale: 1 + 0.018 * a * breath.t,
                transformOrigin: '50% 60%',
              })
            },
          })

          const blinkLoop = { cancelled: false }
          const p = proxy.current
          const run = () => {
            if (blinkLoop.cancelled) return
            if (faceRef.current === 'rest' || faceRef.current === 'done') {
              p.blink = 1
              gsap.delayedCall(0.8, run)
              return
            }
            const wait = 2.1 + Math.random() * 3.4
            gsap.delayedCall(wait, () => {
              if (blinkLoop.cancelled) return
              if (faceRef.current === 'rest' || faceRef.current === 'done') {
                p.blink = 1
                run()
                return
              }
              const double = Math.random() < 0.18
              const tl = gsap.timeline({
                onComplete: run,
                onUpdate: () => setSnap(readState(p, shapeRef.current, faceRef.current)),
              })
              tl.to(p, { blink: 0, duration: 0.06, ease: 'power1.in' })
              tl.to(p, { blink: 1, duration: 0.12, ease: 'power1.out' })
              if (double) {
                tl.to(p, { blink: 0, duration: 0.06, ease: 'power1.in' }, '+=0.08')
                tl.to(p, { blink: 1, duration: 0.12, ease: 'power1.out' })
              }
            })
          }
          run()

          return () => {
            blinkLoop.cancelled = true
          }
        },
      )

      return () => mm.revert()
    },
    { scope: rootRef, dependencies: [pauseIdle, reduced, opts?.layoutKey] },
  )

  const seek = (value: number) => {
    const tween = tweenRef.current
    if (!tween) return
    tween.pause()
    tween.progress(Math.min(1, Math.max(0, value)))
    setSnap(readState(proxy.current, shapeRef.current, faceRef.current))
    setProgress(tween.progress())
  }

  return useMemo(
    () => ({
      eyes: snap.eyes,
      blink: snap.blink,
      light: snap.light,
      progress,
      settle: snap.settle,
      seek,
      rootRef,
    }),
    [snap, progress],
  )
}

function readState(
  p: {
    pupilX: number
    pupilY: number
    openness: number
    gaze: number
    angle: number
    intensity: number
    blink: number
    settle: number
  },
  eyeShape: EyeShape = 'round',
  faceStyle: FaceStyle = 'look',
): { eyes: EyeParams; blink: number; light: LightParams; settle: number } {
  return {
    eyes: {
      pupilX: clampUnit(p.pupilX),
      pupilY: clampUnit(p.pupilY),
      openness: clamp01(p.openness),
      gaze: gazeFromBlend(p.gaze),
      eyeShape,
      faceStyle,
    },
    blink: clamp01(p.blink),
    light: {
      angle: p.angle,
      intensity: clamp01(p.intensity),
    },
    settle: clamp01(p.settle ?? 1),
  }
}
