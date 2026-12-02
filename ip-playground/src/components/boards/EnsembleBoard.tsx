import { useMemo, useState } from 'react'
import {
  ENSEMBLE_META,
  ROLE_COLORS,
  ROLE_ORDER,
  pieceCssStep,
} from '../../rules/index.ts'
import type { EnsembleMode, RoleId } from '../../rules/index.ts'
import {
  ARRAY_CELLS,
  ARRAY_DEFAULT_ROLES,
  BITE_DEFAULT_ROLES,
  BITE_PAIR,
  STACK_DEFAULT_ROLES,
  STACK_PIECES,
  arrayEyes,
  biteEyes,
  type EnsemblePiece,
} from '../../rules/ensemble.ts'
import { useSfx } from '../../audio/SoundProvider.tsx'
import { EnsembleStage } from '../EnsembleStage.tsx'
import { Chip, Field } from '../ui/Controls.tsx'

export function EnsembleBoard() {
  const { playCue } = useSfx()
  const [mode, setMode] = useState<EnsembleMode>('bite')
  const [playKey, setPlayKey] = useState(0)
  const [biteRoles, setBiteRoles] = useState<[RoleId, RoleId]>(BITE_DEFAULT_ROLES)
  const [arrayRoles, setArrayRoles] = useState<[RoleId, RoleId, RoleId, RoleId]>(ARRAY_DEFAULT_ROLES)
  const [stackRoles, setStackRoles] = useState<RoleId[]>(STACK_DEFAULT_ROLES)

  const pickMode = (id: EnsembleMode) => {
    playCue(undefined, true)
    setMode(id)
    setPlayKey((n) => n + 1)
  }

  const pieces = useMemo(() => {
    if (mode === 'bite') return bitePieces(biteRoles)
    if (mode === 'array') return arrayPieces(arrayRoles)
    return stackPieces(stackRoles)
  }, [mode, biteRoles, arrayRoles, stackRoles])

  const stageSize = mode === 'stack' ? { width: 720, height: 560 } : mode === 'array' ? { width: 640, height: 560 } : { width: 680, height: 520 }

  return (
    <section className="board board-ensemble">
      <div className="stage stage-wide">
        <div className="pedestal" />
        <EnsembleStage
          width={stageSize.width}
          height={stageSize.height}
          pieces={pieces}
          playKey={playKey}
          sparks={mode === 'bite' || mode === 'stack'}
          rotationX={mode === 'stack' ? -10 : -6}
          rotationY={mode === 'stack' ? -8 : -10}
          rotationZ={mode === 'stack' ? -3 : -4}
          label={ENSEMBLE_META[mode].label}
        />
        <p className="stage-caption">{ENSEMBLE_META[mode].hint}</p>
      </div>

      <aside className="panel">
        <Field label="官方组合">
          <div className="chip-row">
            {(['bite', 'array', 'stack'] as const).map((id) => (
              <Chip key={id} active={mode === id} hint={ENSEMBLE_META[id].hint} onClick={() => pickMode(id)}>
                {ENSEMBLE_META[id].label}
              </Chip>
            ))}
          </div>
        </Field>

        <button
          type="button"
          className="replay"
          onClick={() => {
            playCue(undefined, true)
            setPlayKey((n) => n + 1)
          }}
        >
          重新播放入场
        </button>

        {mode === 'bite' && (
          <>
            <RoleField
              label="左侧"
              value={biteRoles[0]}
              onChange={(r) => {
                playCue(undefined, true)
                setBiteRoles([r, biteRoles[1]])
              }}
            />
            <RoleField
              label="右侧"
              value={biteRoles[1]}
              onChange={(r) => {
                playCue(undefined, true)
                setBiteRoles([biteRoles[0], r])
              }}
            />
          </>
        )}

        {mode === 'array' &&
          (['左上', '右上', '左下', '右下'] as const).map((label, i) => (
            <RoleField
              key={label}
              label={label}
              value={arrayRoles[i]}
              onChange={(r) => {
                playCue(undefined, true)
                const next = [...arrayRoles] as typeof arrayRoles
                next[i] = r
                setArrayRoles(next)
              }}
            />
          ))}

        {mode === 'stack' && (
          <Field label="堆叠配色（含背面块）">
            <p className="fine-print">
              点色块可改每一块的职能色。背面用霜白黏土、不画五官。官方默认对齐图片 1
              的协作场景（紫、蓝、黄、薄荷）。
            </p>
            <div className="stack-swatches">
              {stackRoles.map((role, i) => (
                <div key={STACK_PIECES[i].key} className="swatch-row">
                  <span>
                    {STACK_PIECES[i].face === 'back' ? '背面' : '正面'} {i + 1}
                  </span>
                  <div className="chip-row">
                    {ROLE_ORDER.map((id) => (
                      <button
                        key={id}
                        type="button"
                        className={`dot${role === id ? ' is-on' : ''}`}
                        style={{ background: ROLE_COLORS[id].mid }}
                        aria-label={ROLE_COLORS[id].label}
                        onClick={() => {
                          playCue(undefined, true)
                          const next = [...stackRoles]
                          next[i] = id
                          setStackRoles(next)
                        }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Field>
        )}
        <p className="fine-print">
          同一套圆角 3D 拼图仔、GraphicFace、弱阴影与音效规则。组合是官方演示，不是完整定制后台。
        </p>
      </aside>
    </section>
  )
}

function RoleField({
  label,
  value,
  onChange,
}: {
  label: string
  value: RoleId
  onChange: (id: RoleId) => void
}) {
  return (
    <Field label={label}>
      <div className="chip-row">
        {ROLE_ORDER.map((id) => (
          <Chip key={id} active={value === id} tone={ROLE_COLORS[id].mid} onClick={() => onChange(id)}>
            {ROLE_COLORS[id].label}
          </Chip>
        ))}
      </div>
    </Field>
  )
}

function bitePieces(roles: [RoleId, RoleId]): EnsemblePiece[] {
  const size = 268
  const step = pieceCssStep(size)
  return [
    {
      key: 'bite-l',
      role: roles[0],
      edges: BITE_PAIR.a,
      eyes: biteEyes('left'),
      face: 'front',
      x: -step / 2,
      y: 8,
      z: 1,
      size,
    },
    {
      key: 'bite-r',
      role: roles[1],
      edges: BITE_PAIR.b,
      eyes: biteEyes('right'),
      face: 'front',
      x: step / 2,
      y: 8,
      z: 2,
      size,
    },
  ]
}

function arrayPieces(roles: [RoleId, RoleId, RoleId, RoleId]): EnsemblePiece[] {
  const size = 188
  const step = pieceCssStep(size)
  const cells = [ARRAY_CELLS.tl, ARRAY_CELLS.tr, ARRAY_CELLS.bl, ARRAY_CELLS.br]
  const pos = [
    { x: -step / 2, y: -step / 2 },
    { x: step / 2, y: -step / 2 },
    { x: -step / 2, y: step / 2 },
    { x: step / 2, y: step / 2 },
  ]
  return cells.map((edges, i) => ({
    key: `arr-${i}`,
    role: roles[i],
    edges,
    eyes: arrayEyes(i),
    face: 'front' as const,
    x: pos[i].x,
    y: pos[i].y,
    z: i,
    size,
  }))
}

function stackPieces(roles: RoleId[]): EnsemblePiece[] {
  return STACK_PIECES.map((piece, i) => ({
    ...piece,
    role: roles[i] ?? 'collaborate',
    eyes: piece.eyes ?? biteEyes('left'),
  }))
}
