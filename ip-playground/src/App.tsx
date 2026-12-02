import { useState } from 'react'
import { MainAgentBoard } from './components/boards/MainAgentBoard.tsx'
import { EnsembleBoard } from './components/boards/EnsembleBoard.tsx'
import { SystemStateBoard } from './components/boards/SystemStateBoard.tsx'
import { SoundProvider, useSfx } from './audio/SoundProvider.tsx'

type BoardId = 'main' | 'ensemble' | 'system'

const BOARDS: { id: BoardId; kicker: string; label: string }[] = [
  { id: 'main', kicker: '01', label: '主 Agent 表情' },
  { id: 'ensemble', kicker: '02', label: '子 Agent 组合' },
  { id: 'system', kicker: '03', label: '系统状态' },
]

function initialBoard(): BoardId {
  if (typeof window === 'undefined') return 'main'
  const q = new URLSearchParams(window.location.search).get('board')
  if (q === 'ensemble' || q === 'system' || q === 'main') return q
  return 'main'
}

export default function App() {
  return (
    <SoundProvider>
      <AppShell />
    </SoundProvider>
  )
}

function AppShell() {
  const [board, setBoard] = useState<BoardId>(initialBoard)
  const { muted, setMuted, playCue } = useSfx()

  const pickBoard = (id: BoardId) => {
    playCue(undefined, true)
    setBoard(id)
  }

  return (
    <div className="app">
      <header className="top">
        <div className="top-copy">
          <p className="eyebrow">Puzzle Agent · Rule Playground</p>
          <h1>拼图仔规则动画</h1>
          <p className="lede">
            一副由代码生成的 SVG 骨骼，所有表情与动作都走参数，不换贴图。
            双眼是唯一的五官，边线是唯一的接口。表情、肢体与音效同一套入场规则。
          </p>
        </div>
        <div className="top-actions">
          <nav className="tabs" aria-label="演示板块">
            {BOARDS.map((b) => (
              <button
                key={b.id}
                type="button"
                className={`tab${board === b.id ? ' is-on' : ''}`}
                onClick={() => pickBoard(b.id)}
              >
                <span className="tab-kicker">{b.kicker}</span>
                {b.label}
              </button>
            ))}
          </nav>
          <button
            type="button"
            className={`sound-toggle${muted ? ' is-off' : ''}`}
            aria-pressed={!muted}
            aria-label={muted ? '已静音' : '声音开'}
            onClick={() => setMuted(!muted)}
          >
            {muted ? '已静音' : '声音开'}
          </button>
        </div>
      </header>

      <main>
        {board === 'main' && <MainAgentBoard />}
        {board === 'ensemble' && <EnsembleBoard />}
        {board === 'system' && <SystemStateBoard />}
      </main>

      <footer className="foot">
        形态以 L0 定稿为准：无眉、无手无脚。休息为眼白加下括号瞳，完成上括号。音效默认开，可在右上关闭。
        prefers-reduced-motion 时仍播放一次性音效，不会循环等待音。
      </footer>
    </div>
  )
}
