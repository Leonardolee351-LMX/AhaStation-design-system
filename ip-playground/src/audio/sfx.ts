/** Official bank plus original synthesized cues (wait / celebrate / arrival / click). */

export type SoundId =
  | 'click'
  | 'message'
  | 'success'
  | 'wait'
  | 'arrival'
  | 'fail'
  | 'celebrate'
  | 'dock'
  | 'undock'

export const SOUND_META: Record<SoundId, { src: string; label: string }> = {
  click: { src: '/sounds/click.wav', label: '点击' },
  message: { src: '/sounds/message.wav', label: '收到信息' },
  success: { src: '/sounds/success.wav', label: '成功' },
  wait: { src: '/sounds/wait.wav', label: '等待' },
  arrival: { src: '/sounds/arrival.wav', label: '新消息到来' },
  fail: { src: '/sounds/fail.wav', label: '失败' },
  celebrate: { src: '/sounds/celebrate.wav', label: '庆祝' },
  dock: { src: '/sounds/dock.wav', label: '接入屏幕' },
  undock: { src: '/sounds/undock.wav', label: '拔出屏幕' },
}

export type CueSfx = {
  id: SoundId
  loop?: boolean
  /** Seconds after the state enter. Used so dock plays at seat, etc. */
  delay?: number
}

const HEAVY: SoundId[] = ['message', 'success', 'wait', 'arrival', 'fail', 'celebrate', 'dock', 'undock']

let muted = false
let reducedMotion = false
let loopEl: HTMLAudioElement | null = null
let heavyEl: HTMLAudioElement | null = null
const pool = new Map<SoundId, HTMLAudioElement>()
const pending: number[] = []

export function setSfxMuted(value: boolean) {
  muted = value
  if (value) stopAllSfx()
}

export function setSfxReducedMotion(value: boolean) {
  reducedMotion = value
  if (value) stopLoopSfx(60)
}

export function isSfxMuted(): boolean {
  return muted
}

function audio(id: SoundId): HTMLAudioElement {
  let el = pool.get(id)
  if (!el) {
    el = new Audio(SOUND_META[id].src)
    el.preload = 'auto'
    pool.set(id, el)
  }
  return el
}

function clearPending() {
  for (const t of pending) window.clearTimeout(t)
  pending.length = 0
}

export function stopLoopSfx(fadeMs = 90) {
  const el = loopEl
  loopEl = null
  if (!el) return
  el.loop = false
  if (fadeMs <= 0) {
    el.pause()
    el.currentTime = 0
    el.volume = 1
    return
  }
  const start = el.volume
  const t0 = performance.now()
  const tick = () => {
    const t = Math.min(1, (performance.now() - t0) / fadeMs)
    el.volume = start * (1 - t)
    if (t < 1 && loopEl !== el) {
      requestAnimationFrame(tick)
      return
    }
    el.pause()
    el.currentTime = 0
    el.volume = 1
  }
  requestAnimationFrame(tick)
}

export function stopHeavySfx() {
  if (!heavyEl) return
  heavyEl.pause()
  heavyEl.currentTime = 0
  heavyEl = null
}

export function stopAllSfx() {
  clearPending()
  stopLoopSfx(0)
  stopHeavySfx()
  const click = pool.get('click')
  if (click) {
    click.pause()
    click.currentTime = 0
  }
}

function startNow(id: SoundId, loop: boolean) {
  const el = audio(id)
  try {
    el.pause()
    el.currentTime = 0
    el.loop = loop
    el.volume = 1
    const p = el.play()
    if (p && typeof p.catch === 'function') p.catch(() => {})
  } catch {
    /* autoplay can fail before a user gesture; the next click retries */
  }
  if (loop) loopEl = el
  else if (HEAVY.includes(id)) heavyEl = el
}

export function playSfx(id: SoundId, opts?: { loop?: boolean; delay?: number }) {
  if (muted) return
  const loop = Boolean(opts?.loop)
  if (loop && reducedMotion) return
  const run = () => {
    if (muted) return
    if (loop && reducedMotion) return
    if (loop) {
      stopLoopSfx(0)
      stopHeavySfx()
    } else if (HEAVY.includes(id)) {
      stopLoopSfx(60)
      stopHeavySfx()
    }
    startNow(id, loop)
  }
  const delay = opts?.delay ?? 0
  if (delay > 0) {
    const t = window.setTimeout(run, delay * 1000)
    pending.push(t)
    return
  }
  run()
}

/**
 * Enter a state cue. Stops any previous loop / pending delay.
 * If `sfx` is set, it wins over a UI click. If not, `fallbackClick`
 * plays click.wav for a discrete chip press.
 */
export function playCueSfx(sfx?: CueSfx | null, fallbackClick = false) {
  clearPending()
  stopLoopSfx(sfx?.loop ? 0 : 80)
  if (sfx) {
    if (HEAVY.includes(sfx.id) || sfx.loop) stopHeavySfx()
    playSfx(sfx.id, { loop: sfx.loop, delay: sfx.delay })
    return
  }
  if (fallbackClick) playSfx('click')
}
