import { Easing, interpolate, useCurrentFrame } from 'remotion'
import { DEFAULT_EYES, HERO_POSE } from '../rules/index.ts'
import { PuzzleAgent } from '../components/PuzzleAgent.tsx'

/**
 * First Remotion try: the same hero PuzzleAgent view module, driven by frame.
 * Preview:  npm run remotion:studio
 * Render:   npm run remotion:render
 */
export function MainAgentPreview() {
  const frame = useCurrentFrame()
  const rotY = interpolate(frame, [0, 90], [HERO_POSE.rotationY - 8, HERO_POSE.rotationY + 8], {
    easing: Easing.inOut(Easing.sin),
  })
  const blinkCycle = frame % 50
  const blink =
    blinkCycle < 5
      ? interpolate(blinkCycle, [0, 2, 5], [1, 0.08, 1], {
          easing: Easing.linear,
        })
      : 1

  return (
    <div
      style={{
        width: 1080,
        height: 1080,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(180deg, #fbfcff 0%, #eef2fb 100%)',
      }}
    >
      <PuzzleAgent
        size={760}
        profile="hero"
        eyes={DEFAULT_EYES}
        blink={blink}
        rotation={HERO_POSE.rotationZ}
        rotationY={rotY}
        rotationX={HERO_POSE.rotationX}
        showGround
        label="主 Agent"
      />
    </div>
  )
}
