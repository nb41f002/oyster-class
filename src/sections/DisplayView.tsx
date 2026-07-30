import { useMemo } from 'react'
import { useGuild } from '@/store/guild'
import { classIconImg, getLevel } from '@contracts/guild'
import PaperDoll from '@/components/PaperDoll'
import { X, Crown } from 'lucide-react'
import { cn } from '@/lib/utils'
import BossBar from '@/components/BossBar'

interface Props {
  onClose: () => void
}

/** 投影展示模式：大畫面、唯讀、即時同步 */
export default function DisplayView({ onClose }: Props) {
  const { state, roomName, roomCode } = useGuild()
  const classes = state?.classes ?? []

  const teamRows = useMemo(
    () =>
      classes
        .map(c => {
          const students = state?.students[c.id] ?? []
          return { ...c, count: students.length, total: students.reduce((s, x) => s + x.exp, 0) }
        })
        .sort((a, b) => b.total - a.total),
    [state, classes],
  )
  const maxTeam = Math.max(1, ...teamRows.map(t => t.total))

  const top6 = useMemo(
    () =>
      classes
        .flatMap(c => (state?.students[c.id] ?? []).map(s => ({ ...s, className: c.name, color: c.color })))
        .sort((a, b) => b.exp - a.exp)
        .slice(0, 6),
    [state, classes],
  )

  const recent = (state?.logs ?? []).slice(0, 6)

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#171209]">
      {/* top bar */}
      <div className="sticky top-0 z-10 flex items-center gap-4 border-b border-[#3a2f1d] bg-[#1c1610]/95 px-6 py-3 backdrop-blur">
        <img src="/characters/guild-master.webp" alt="" className="h-10 w-10 object-contain" />
        <div className="min-w-0">
          <div className="font-display gold-text text-sm font-black tracking-widest">FOODIE GUILD</div>
          <div className="truncate font-black text-[#f0e6c8]">{roomName || '美食勇者冒險公會'}</div>
        </div>
        <div className="ml-auto flex items-center gap-4">
          <div className="hidden items-center gap-2 rounded-lg border border-[#4a3d28] bg-[#241d14] px-3 py-1.5 sm:flex">
            <span className="text-xs text-[#8a7d5e]">房間碼</span>
            <span className="font-display text-lg font-black tracking-[0.3em] text-[#f0cd6b]">{roomCode}</span>
          </div>
          <button onClick={onClose} className="btn-ghost-dark"><X size={15} /> 離開展示</button>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-8 p-6">
        <BossBar />

        {/* team battle */}
        <div className="guild-panel p-6">
          <h2 className="mb-5 text-center text-xl font-black text-[#e8dcb8]">⚔️ 隊伍對抗賽 ⚔️</h2>
          <div className="space-y-5">
            {teamRows.map((t, i) => (
              <div key={t.id} className="flex items-center gap-4">
                <img src={classIconImg(t.iconJobId)} alt="" className="h-16 w-16 object-contain" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-lg font-black text-[#f0e6c8]">
                      {i === 0 && '👑 '}{t.name} <span className="text-sm font-normal text-[#8a7d5e]">（{t.count} 人）</span>
                    </span>
                    <span className="font-display shrink-0 text-2xl font-black text-[#f0cd6b]">{t.total}</span>
                  </div>
                  <div className="exp-bar-track mt-2 h-5">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${(t.total / maxTeam) * 100}%`, background: `linear-gradient(90deg, ${t.color}aa, ${t.color})`, boxShadow: `0 0 12px ${t.color}99` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* top heroes */}
        <div>
          <h2 className="mb-4 flex items-center justify-center gap-2 text-center text-xl font-black text-[#e8dcb8]">
            <Crown size={20} className="text-[#d4a437]" /> 英雄榜
          </h2>
          {top6.length === 0 ? (
            <div className="guild-panel p-8 text-center text-[#8a7d5e]">等待勇者們寫下傳說…</div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {top6.map((s, i) => {
                const lv = getLevel(s.exp)
                return (
                  <div key={s.id} className={cn('guild-panel relative flex flex-col items-center gap-1.5 p-4 text-center', i === 0 && 'animate-glow border-[#d4a437]')}>
                    <span className={cn('font-display absolute left-2.5 top-2 text-xl font-black', i === 0 ? 'text-[#f0cd6b]' : i === 1 ? 'text-[#c8c8d0]' : i === 2 ? 'text-[#c98d5a]' : 'text-[#6b5f45]')}>
                      {i + 1}
                    </span>
                    <PaperDoll equipped={s.equipped} look={s.look} className="w-20" />
                    <div className="truncate font-bold text-[#f0e6c8]">{s.name}</div>
                    <div className="text-[11px] text-[#8a7d5e]">{s.className}</div>
                    <div className="font-display rounded-full border border-[#8a6d2a] bg-[#2e2110] px-2 py-0.5 text-[11px] font-bold text-[#f0cd6b]">
                      Lv.{lv.lv} · {s.exp}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* recent deeds */}
        <div className="guild-panel p-5">
          <h2 className="mb-3 text-center text-lg font-black text-[#e8dcb8]">📜 最新冒險事蹟</h2>
          <div className="space-y-2">
            {recent.length === 0 && <div className="py-4 text-center text-sm text-[#8a7d5e]">尚無事蹟</div>}
            {recent.map(l => (
              <div key={l.id} className="rounded-lg border border-[#3a2f1d] bg-[#1f1912] px-4 py-2.5 text-center text-[15px] text-[#d8cba8]">
                {l.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
