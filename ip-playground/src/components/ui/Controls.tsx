import type { CSSProperties, ReactNode } from 'react'

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  display?: string
}) {
  return (
    <label className="ctrl">
      <span className="ctrl-row">
        <span className="ctrl-label">{label}</span>
        <span className="ctrl-val">{display ?? formatNum(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}

export function Chip({
  active,
  onClick,
  children,
  hint,
  tone,
}: {
  active?: boolean
  onClick: () => void
  children: ReactNode
  hint?: string
  tone?: string
}) {
  return (
    <button
      type="button"
      className={`chip${active ? ' is-on' : ''}`}
      onClick={onClick}
      title={hint}
      style={tone ? ({ '--chip-tone': tone } as CSSProperties) : undefined}
    >
      {children}
    </button>
  )
}

export function Field({
  label,
  children,
  open,
  onToggle,
}: {
  label: string
  children: ReactNode
  open?: boolean
  onToggle?: () => void
}) {
  const collapsible = typeof onToggle === 'function'
  return (
    <div className="field">
      {collapsible ? (
        <button
          type="button"
          className={`field-label field-disclose${open ? ' is-open' : ''}`}
          onClick={onToggle}
          aria-expanded={open}
        >
          <span>{label}</span>
          <span className="field-chevron" aria-hidden>
            ▾
          </span>
        </button>
      ) : (
        <div className="field-label">{label}</div>
      )}
      {!collapsible || open ? children : null}
    </div>
  )
}

function formatNum(n: number): string {
  if (Number.isInteger(n)) return String(n)
  return n.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}
