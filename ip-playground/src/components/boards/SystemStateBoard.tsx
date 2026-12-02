import { useEffect, useState } from 'react'
import {
  DEFAULT_EDGES,
  HERO_POSE,
  SYSTEM_STATES,
  SYSTEM_STATE_EYES,
  SYSTEM_STATE_GROUPS,
  systemStateById,
  type SystemStateId,
} from '../../rules/index.ts'
import { useTweenedAgent } from '../../hooks/useTweenedAgent.ts'
import { useSfx } from '../../audio/SoundProvider.tsx'
import { stopLoopSfx } from '../../audio/sfx.ts'
import { systemCue } from '../../rules/index.ts'
import { HeroFillet } from '../HeroFillet.tsx'
import { Chip, Field } from '../ui/Controls.tsx'

export function SystemStateBoard() {
  const { playCue } = useSfx()
  const [state, setState] = useState<SystemStateId>('wait')
  const [playKey, setPlayKey] = useState(0)
  const meta = systemStateById(state)
  const motion = useTweenedAgent(
    { eyes: SYSTEM_STATE_EYES[state] },
    {
      breath: state === 'wait' ? 0.15 : state === 'fail' ? 0.1 : 0.35,
      layoutKey: `${state}-${playKey}`,
    },
  )

  const pick = (id: SystemStateId) => {
    setState(id)
    setPlayKey((n) => n + 1)
    playCue(systemCue(id).sfx, true)
  }

  const replay = () => {
    setPlayKey((n) => n + 1)
    playCue(systemCue(state).sfx, false)
  }

  useEffect(() => {
    playCue(systemCue(state).sfx, false)
    return () => stopLoopSfx(80)
    // First mount only — later enters go through pick / replay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section className="board">
      <div className="stage stage-hero">
        <div className="pedestal" />
        <div ref={motion.rootRef} className="actor">
          <HeroFillet
            width={560}
            height={520}
            size={400}
            heroRole="default"
            emotion={meta.emotion}
            edges={DEFAULT_EDGES}
            eyes={motion.eyes}
            blink={motion.blink}
            light={motion.light}
            settle={motion.settle}
            showProp={false}
            rotationX={HERO_POSE.rotationX}
            rotationY={HERO_POSE.rotationY}
            rotationZ={HERO_POSE.rotationZ}
            systemState={state}
            playKey={playKey}
            label={meta.label}
          />
        </div>
        <p className="stage-caption">{`${meta.label} · ${meta.hint}`}</p>
      </div>

      <aside className="panel">
        {SYSTEM_STATE_GROUPS.map((g) => (
          <Field key={g.id} label={g.label}>
            <div className="chip-row">
              {SYSTEM_STATES.filter((s) => s.group === g.id).map((s) => (
                <Chip
                  key={s.id}
                  active={state === s.id}
                  hint={s.hint}
                  onClick={() => pick(s.id)}
                >
                  {s.label}
                </Chip>
              ))}
            </div>
          </Field>
        ))}
        <button type="button" className="replay" onClick={replay}>
          重新播放过渡
        </button>
        <p className="fine-print">
          等待 / 成功 / 失败 / 接入 / 拔出是可点的运行状态示范；下方四项对齐图片 1 的「形象动作 /
          使用场景」。角色是同一只圆角 3D 拼图仔，场景道具也是三维黏土件，不是海报贴图。
        </p>
      </aside>
    </section>
  )
}
