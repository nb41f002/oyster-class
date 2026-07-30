import { useMemo, useState } from 'react'
import { useGuild } from '@/store/guild'
import { classIconImg, getLevel } from '@contracts/guild'
import PaperDoll from '@/components/PaperDoll'
import { cn } from '@/lib/utils'
import { Trophy } from 'lucide-react'

export default function Leaderboard() {
  const { state } = useGuild()
  const [scope, setScope] = useState<string>('all')

  const classes = state?.classes ?? []

  const rows = useMemo(() => {
    const list = scope === 'all' ? classes : classes.filter(c => c.id === scope)
    return list
      .flatMap(c => (state?.students[c.id] ?? []).map(s => ({ ...s, className: c.name, color: c.color })))
      .sort((a, b) => b.exp - a.exp)
  }, [state, scope, classes])

  const teamRows = useMemo(
    () =>
      classes
        .map(c => {
          const students = state?.students[c.id] ?? []
          return {
            ...c,
            count: students.length,
            total: students.reduce((s, x) => s + x.exp, 0),
            avg: students.length ? Math.round(students.reduce((s, x) => s + x.exp, 0) / students.length) : 0,
          }
        })
        .sort((a, b) => b.total - a.total),
    [state, classes],
  )
  const maxTeam = Math.max(1, ...teamRows.map(t => t.total))

  const rankStyle = (i: number) =>
    i === 0 ? 'text-[#f0cd6b]' : i === 1 ? 'text-[#c8c8d0]' : i === 2 ? 'text-[#c98d5a]' : 'text-[#8a7d5e]'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-black text-[#f0e6c8]">
          <Trophy size={22} className="text-[#d4a437]" /> 英雄排行榜
        </h1>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <button onClick={() => setScope('all')} className={cn('btn-ghost-dark px-3 py-1 text-xs', scope === 'all' && 'border-[#d4a437] text-[#f0cd6b]')}>
            全公會
          </button>
          {classes.map(c => (
            <button key={c.id} onClick={() => setScope(c.id)} className={cn('btn-ghost-dark px-3 py-1 text-xs', scope === c.id && 'border-[#d4a437] text-[#f0cd6b]')}>
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* team battle */}
      <div className="guild-panel p-5">
        <h2 className="mb-4 text-base font-black text-[#e8dcb8]">⚔️ 隊伍對抗賽（總 EXP）</h2>
        <div className="space-y-3">
          {teamRows.map((t, i) => (
            <div key={t.id} className="flex items-center gap-3">
              <img src={classIconImg(t.iconJobId)} alt="" className="h-11 w-11 object-contain" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-bold text-[#e8dcb8]">
                    {i === 0 && '👑 '}{t.name} <span className="text-xs font-normal text-[#8a7d5e]">（{t.count} 人・平均 {t.avg}）</span>
                  </span>
                  <span className="font-display shrink-0 text-sm font-black text-[#f0cd6b]">{t.total}</span>
                </div>
                <div className="exp-bar-track mt-1 h-3">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(t.total / maxTeam) * 100}%`, background: `linear-gradient(90deg, ${t.color}aa, ${t.color})`, boxShadow: `0 0 8px ${t.color}88` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* individual */}
      <div className="guild-panel overflow-hidden">
        <div className="grid grid-cols-[3rem_1fr_8rem_6rem] items-center gap-2 border-b border-[#4a3d28] bg-[#1f1912] px-4 py-2.5 text-xs font-bold text-[#8a7d5e]">
          <span>名次</span><span>勇者</span><span>等級稱號</span><span className="text-right">EXP</span>
        </div>
        {rows.length === 0 && <div className="p-8 text-center text-sm text-[#8a7d5e]">尚無勇者資料</div>}
        <div className="max-h-[60vh] overflow-y-auto">
          {rows.map((s, i) => {
            const lv = getLevel(s.exp)
            return (
              <div
                key={s.id}
                className={cn(
                  'grid grid-cols-[3rem_1fr_8rem_6rem] items-center gap-2 border-b border-[#2a2115] px-4 py-2.5',
                  i < 3 && 'bg-[#2a2115]/60',
                )}
              >
                <span className={cn('font-display text-xl font-black', rankStyle(i))}>{i + 1}</span>
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="w-11 shrink-0 rounded-lg border border-[#3a2f1d] bg-[#1f1912] p-0.5">
                    <PaperDoll equipped={s.equipped} look={s.look} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-bold text-[#f0e6c8]">{s.name}</span>
                    <span className="block truncate text-[11px] text-[#8a7d5e]">{s.className}</span>
                  </span>
                </span>
                <span className="truncate text-sm text-[#c9b98a]">
                  <span className="font-display font-bold text-[#f0cd6b]">Lv.{lv.lv}</span> {lv.title}
                </span>
                <span className="font-display text-right text-lg font-black text-[#b8d47a]">{s.exp}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
