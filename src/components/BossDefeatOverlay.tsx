import { useEffect, useMemo, useState } from 'react'
import { useGuild } from '@/store/guild'
import { BOSS_TITLES } from '@contracts/guild'

const CONFETTI_COLORS = ['#f0cd6b', '#fff3c9', '#e8dcb8', '#d4a437', '#b8d47a']

/** 御廚討伐成功的全場慶祝 */
export default function BossDefeatOverlay() {
  const { bossJustDefeated, dismissBossOverlay, state } = useGuild()
  const [phase, setPhase] = useState(0)
  const day = state?.day ?? 5
  const isFinal = day >= 5
  const battle = BOSS_TITLES[day] ?? BOSS_TITLES[5]

  useEffect(() => {
    setPhase(0)
    if (!bossJustDefeated) return
    const t1 = setTimeout(() => setPhase(1), 60)
    const t2 = setTimeout(() => dismissBossOverlay(), 6000)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [bossJustDefeated, dismissBossOverlay])

  const confetti = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 1.2,
        dur: 2.6 + Math.random() * 1.8,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 6 + Math.random() * 8,
        rot: Math.random() * 360,
      })),
    [bossJustDefeated],
  )

  if (!bossJustDefeated) return null

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center overflow-hidden" onClick={dismissBossOverlay}>
      <div className={`absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-700 ${phase ? 'opacity-100' : 'opacity-0'}`} />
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
      <div className={`relative flex max-w-lg flex-col items-center px-6 text-center transition-all duration-700 ${phase ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}>
        <div className="font-display gold-text text-5xl font-black tracking-widest drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)] sm:text-6xl">
          VICTORY!
        </div>
        <div className="animate-glow rpg-frame mt-6 flex h-40 w-40 items-center justify-center rounded-3xl bg-gradient-to-b from-[#3a3226] to-[#1f1912]">
          <img src="/characters/golden-chef.webp" alt="金湯匙御廚" className="h-36 w-36 object-contain" />
        </div>
        <div className="mt-5 text-2xl font-black text-[#f0e6c8]">
          {isFinal ? '金湯匙御廚認輸了！' : `DAY ${day}【${battle.title}】討伐成功！`}
        </div>
        <div className="mt-2 text-lg italic text-[#c9b98a]">
          {isFinal ? '「是我錯了……家鄉的味道，才是最頂級的美味。」' : '御廚撤退了……但他明天還會再來！'}
        </div>
        {isFinal && (
          <div className="mt-4 flex items-center gap-2 rounded-full border border-[#8a6d2a] bg-[#2e2110]/90 px-6 py-2 text-base font-bold text-[#f0cd6b]">
            <img src="/doll/item-golden-spoon.webp" alt="" className="h-7 w-7 object-contain" />
            全公會獲得傳說神器【金湯匙】！
          </div>
        )}
        <div className="mt-3 text-xs text-[#8a7d5e]">點擊任意處繼續</div>
      </div>
    </div>
  )
}
