import { useState } from 'react'
import {
  AGENT_STATES,
  DEFAULT_AGENT_STATE,
  DEFAULT_EYES,
  DEFAULT_FORMS,
  EDGE_FORM_LABEL,
  EDGE_FORMS,
  EDGE_SIDE_LABEL,
  EDGE_SIDES,
  EMOTION_EYES,
  EMOTION_META,
  HERO_POSE,
  PRIMARY_EMOTIONS,
  OFFICIAL_ROLE_META,
  SHEET_FORM_PRESETS,
  agentStateById,
  edgesFromForms,
} from '../../rules/index.ts'
import type {
  AgentStateId,
  EdgeForm,
  EdgeFormMap,
  EdgeSide,
  EmotionId,
  EyeParams,
  GazeRelation,
  LightParams,
} from '../../rules/index.ts'
import { useTweenedAgent } from '../../hooks/useTweenedAgent.ts'
import { useSfx } from '../../audio/SoundProvider.tsx'
import { expressionCue } from '../../rules/index.ts'
import { HeroFillet } from '../HeroFillet.tsx'
import { Chip, Field, Slider } from '../ui/Controls.tsx'

const GAZE_OPTIONS: { id: GazeRelation; label: string }[] = [
  { id: 'diverge', label: '散开' },
  { id: 'parallel', label: '平行' },
  { id: 'converge', label: '聚合' },
]

const FRONT_POSE = { rotationX: 0, rotationY: 0, rotationZ: 0 }

function formsEqual(a: EdgeFormMap, b: EdgeFormMap): boolean {
  return EDGE_SIDES.every((s) => a[s] === b[s])
}

export function MainAgentBoard() {
  const { playCue } = useSfx()
  const [agentState, setAgentState] = useState<AgentStateId>(DEFAULT_AGENT_STATE.id)
  const [emotion, setEmotion] = useState<EmotionId | 'custom'>(DEFAULT_AGENT_STATE.emotion)
  const [eyes, setEyes] = useState<EyeParams>(DEFAULT_EYES)
  const [light, setLight] = useState<LightParams>({ angle: 318, intensity: 0.9 })
  const [breath, setBreath] = useState(0.7)
  const [heroRole, setHeroRole] = useState<AgentStateId>(DEFAULT_AGENT_STATE.id)
  const [showProp, setShowProp] = useState(DEFAULT_AGENT_STATE.showProp)
  const [pose, setPose] = useState({ ...DEFAULT_AGENT_STATE.pose })
  const [forms, setForms] = useState<EdgeFormMap>({ ...DEFAULT_AGENT_STATE.forms })
  const [bodyPlayKey, setBodyPlayKey] = useState(0)
  const [edgesOpen, setEdgesOpen] = useState(false)

  const wrapBreath =
    emotion === 'rest' || emotion === 'think' || emotion === 'focus' || emotion === 'review'
      ? breath * 0.12
      : breath
  const motion = useTweenedAgent({ eyes, light }, { breath: wrapBreath })
  const edges = edgesFromForms(forms)

  const applyEyes = (next: EyeParams, id: EmotionId | 'custom', withSound = true) => {
    setEyes(next)
    setEmotion(id)
    setBodyPlayKey((n) => n + 1)
    if (withSound) {
      const sfx = id === 'custom' ? undefined : expressionCue(id).sfx
      playCue(sfx, true)
    }
  }

  const patchEyes = (patch: Partial<EyeParams>, withSound = false) => {
    applyEyes({ ...eyes, ...patch }, 'custom', withSound)
  }

  const patchPose = (patch: Partial<typeof pose>) => {
    setPose((prev) => ({ ...prev, ...patch }))
  }

  const setSide = (side: EdgeSide, form: EdgeForm) => {
    playCue(undefined, true)
    setForms((prev) => ({ ...prev, [side]: form }))
  }

  const applyState = (id: AgentStateId) => {
    const s = agentStateById(id)
    setAgentState(s.id)
    setHeroRole(s.id)
    setShowProp(s.showProp)
    setForms({ ...s.forms })
    setPose({ ...s.pose })
    applyEyes({ ...EMOTION_EYES[s.emotion] }, s.emotion)
  }

  const stateActive = (id: AgentStateId) => {
    const s = agentStateById(id)
    return (
      agentState === id &&
      heroRole === s.id &&
      showProp === s.showProp &&
      emotion === s.emotion &&
      formsEqual(forms, s.forms)
    )
  }

  return (
    <section className="board">
      <div className="stage stage-hero">
        <div className="pedestal" />
        <div ref={motion.rootRef} className="actor">
          <HeroFillet
            width={520}
            height={520}
            size={440}
            heroRole={heroRole}
            emotion={emotion}
            edges={edges}
            eyes={motion.eyes}
            blink={motion.blink}
            light={motion.light}
            settle={motion.settle}
            bodyPlayKey={bodyPlayKey}
            showProp={showProp}
            rotationX={pose.rotationX}
            rotationY={pose.rotationY}
            rotationZ={pose.rotationZ}
            label="主 Agent"
          />
        </div>
        <p className="stage-caption">
          {`${agentStateById(agentState).label} · ${
            emotion === 'custom' ? '自定义参数' : `${EMOTION_META[emotion].label} · ${EMOTION_META[emotion].hint}`
          }`}
        </p>
      </div>

      <aside className="panel">
        <Field label="形象状态">
          <div className="chip-row">
            {AGENT_STATES.map((s) => (
              <Chip
                key={s.id}
                active={stateActive(s.id)}
                hint={s.hint}
                tone={s.id === 'default' ? undefined : OFFICIAL_ROLE_META[s.id].mid}
                onClick={() => applyState(s.id)}
              >
                {s.label}
              </Chip>
            ))}
          </div>
        </Field>

        <Field
          label="四边形态"
          open={edgesOpen}
          onToggle={() => {
            playCue(undefined, true)
            setEdgesOpen((v) => !v)
          }}
        >
          {EDGE_SIDES.map((side) => (
            <div key={side} className="chip-row" style={{ marginTop: side === 'top' ? 0 : 8 }}>
              <span className="edge-side-label">{EDGE_SIDE_LABEL[side]}</span>
              {EDGE_FORMS.map((form) => (
                <Chip
                  key={form}
                  active={forms[side] === form}
                  onClick={() => setSide(side, form)}
                >
                  {EDGE_FORM_LABEL[form]}
                </Chip>
              ))}
            </div>
          ))}
          <div className="chip-row" style={{ marginTop: 10 }}>
            <Chip
              active={formsEqual(forms, DEFAULT_FORMS)}
              onClick={() => {
                playCue(undefined, true)
                setForms({ ...DEFAULT_FORMS })
              }}
            >
              官方
            </Chip>
            {SHEET_FORM_PRESETS.map((p) => (
              <Chip
                key={p.id}
                active={formsEqual(forms, p.forms)}
                onClick={() => {
                  playCue(undefined, true)
                  setForms({ ...p.forms })
                }}
              >
                {p.label}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="表情 / 状态">
          <div className="chip-row">
            {PRIMARY_EMOTIONS.map((id) => (
              <Chip
                key={id}
                active={emotion === id}
                hint={EMOTION_META[id].hint}
                onClick={() => applyEyes({ ...EMOTION_EYES[id] }, id)}
              >
                {EMOTION_META[id].label}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="眼睛三参数">
          <Slider
            label="瞳孔位移 X"
            min={-1}
            max={1}
            step={0.01}
            value={eyes.pupilX}
            onChange={(v) => patchEyes({ pupilX: v })}
          />
          <Slider
            label="瞳孔位移 Y（上为负）"
            min={-1}
            max={1}
            step={0.01}
            value={eyes.pupilY}
            onChange={(v) => patchEyes({ pupilY: v })}
          />
          <Slider
            label="睁合度"
            min={0}
            max={1}
            step={0.01}
            value={eyes.openness}
            onChange={(v) => patchEyes({ openness: v })}
          />
          <div className="chip-row" style={{ marginTop: 8 }}>
            {GAZE_OPTIONS.map((g) => (
              <Chip
                key={g.id}
                active={eyes.gaze === g.id}
                onClick={() => patchEyes({ gaze: g.id }, true)}
              >
                视线 {g.label}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="三轴旋转（Three.js 圆角挤出）">
          <Slider
            label="Rotate X"
            min={-45}
            max={45}
            step={1}
            value={pose.rotationX}
            display={`${Math.round(pose.rotationX)}°`}
            onChange={(v) => patchPose({ rotationX: v })}
          />
          <Slider
            label="Rotate Y"
            min={-45}
            max={45}
            step={1}
            value={pose.rotationY}
            display={`${Math.round(pose.rotationY)}°`}
            onChange={(v) => patchPose({ rotationY: v })}
          />
          <Slider
            label="Rotate Z"
            min={-45}
            max={45}
            step={1}
            value={pose.rotationZ}
            display={`${Math.round(pose.rotationZ)}°`}
            onChange={(v) => patchPose({ rotationZ: v })}
          />
          <div className="chip-row" style={{ marginTop: 8 }}>
            <Chip
              active={false}
              onClick={() => {
                playCue(undefined, true)
                setPose({ ...HERO_POSE })
              }}
            >
              复位官方 3/4 姿态
            </Chip>
            <Chip
              active={false}
              onClick={() => {
                playCue(undefined, true)
                setPose({ ...FRONT_POSE })
              }}
            >
              正面
            </Chip>
          </div>
        </Field>

        <Field label="光向与体积">
          <Slider
            label="光向角度"
            min={0}
            max={360}
            step={1}
            value={light.angle}
            display={`${Math.round(light.angle)}°`}
            onChange={(v) => setLight({ ...light, angle: v })}
          />
          <Slider
            label="光强"
            min={0}
            max={1}
            step={0.01}
            value={light.intensity}
            onChange={(v) => setLight({ ...light, intensity: v })}
          />
          <Slider
            label="呼吸幅度"
            min={0}
            max={1}
            step={0.01}
            value={breath}
            onChange={setBreath}
          />
        </Field>

        <Field label="过渡进度（可 seek）">
          <Slider
            label="最近一次表情过渡"
            min={0}
            max={1}
            step={0.01}
            value={motion.progress}
            onChange={motion.seek}
          />
        </Field>
      </aside>
    </section>
  )
}
