import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.ts'
import {
  isSfxMuted,
  playCueSfx,
  setSfxMuted,
  setSfxReducedMotion,
  stopAllSfx,
  type CueSfx,
} from './sfx.ts'

type SoundApi = {
  muted: boolean
  setMuted: (value: boolean) => void
  playCue: (sfx?: CueSfx | null, fallbackClick?: boolean) => void
}

const SoundCtx = createContext<SoundApi>({
  muted: false,
  setMuted: () => {},
  playCue: playCueSfx,
})

export function SoundProvider({ children }: { children: ReactNode }) {
  const [muted, setMutedState] = useState(() => isSfxMuted())
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    setSfxMuted(muted)
  }, [muted])

  useEffect(() => {
    setSfxReducedMotion(reduced)
  }, [reduced])

  useEffect(() => () => stopAllSfx(), [])

  const api = useMemo<SoundApi>(
    () => ({
      muted,
      setMuted: setMutedState,
      playCue: playCueSfx,
    }),
    [muted],
  )

  return <SoundCtx.Provider value={api}>{children}</SoundCtx.Provider>
}

export function useSfx(): SoundApi {
  return useContext(SoundCtx)
}
