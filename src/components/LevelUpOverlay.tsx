import { useEffect, useMemo, useState } from 'react'
import { useGuild } from '@/store/guild'
import PaperDoll from './PaperDoll'

const CONFETTI_COLORS = ['#f0cd6b', '#b8d47a', '#e8dcb8', '#7a9e4e', '#d4a437', '#fff3c9']

export default function LevelUpOverlay() {
  const { levelUpQueue, dismissLevelUp, state } = useGuild()
  const ev = levelUpQueue[0]
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    setPhase(0)
    if (!ev) return
    const t1 = setTimeout(() => setPhase(1), 60)
    const t2 = setTimeout(() => dismissLevelUp(), 3200)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [ev, dismissLevelUp])

  const { equipped, look } = useMemo(() => {
    if (!ev || !state) return { equipped: {}, look: undefined }
    for (const list of Object.values(state.students)) {
      const st = list.find(s => s.id === ev.studentId)
      if (st) return { equipped: st.equipped, look: st.look }
    }
    return { equipped: {}, look: undefined }
  }, [ev, state])

  const confetti = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.9,
        dur: 2.2 + Math.random() * 1.6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 5 + Math.random() * 7,
        rot: Math.random() * 360,
      })),
    [ev],
  )

  if (!ev) return null

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden" onClick={dismissLevelUp}>
      <div className={`absolute inset-0 bg-black/75 backdrop-blur-sm transition-opacity duration-500 ${phase ? 'opacity-100' : 'opacity-0'}`} />
      {phase > 0 &&
        confetti.map((c, i) => (
          <span
            key={i}
            className="pointer-events-none absolute top-0"
            style={{
              left: `${c.left}%`,
              width: c.size,
              height: c.size * 0.55,
              background: c.color,
              transform: `rotate(${c.rot}deg)`,
              animation: `confetti-fall ${c.dur}s linear ${c.delay}s forwards`,
            }}
          />
        ))}
      <div
        className={`relative flex flex-col items-center transition-all duration-500 ${phase ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}
      >
        <div className="font-display gold-text text-5xl font-black tracking-widest drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)] sm:text-6xl">
          LEVEL UP!
        </div>
        <div className="animate-glow rpg-frame mt-6 flex h-40 w-40 items-center justify-center rounded-3xl bg-gradient-to-b from-[#3a3226] to-[#1f1912]">
          <PaperDoll equipped={equipped} look={look} className="w-[92%]" />
        </div>
        <div className="mt-5 text-2xl font-black text-[#f0e6c8] drop-shadow">「{ev.studentName}」</div>
        <div className="mt-1 text-lg text-[#c9b98a]">
          晉升 <span className="font-display font-black text-[#f0cd6b]">Lv.{ev.newLevel}</span>
        </div>
        <div className="mt-2 rounded-full border border-[#8a6d2a] bg-[#2e2110]/80 px-5 py-1.5 text-base font-bold text-[#f0cd6b]">
          【{ev.newTitle}】
        </div>
      </div>
    </div>
  )
}
