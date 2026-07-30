import { useMemo, useState } from 'react'
import { useGuild } from '@/store/guild'
import { cn } from '@/lib/utils'
import { BookOpen } from 'lucide-react'
import type { LogKind } from '@contracts/guild'

const KIND_STYLE: Record<LogKind, { label: string; cls: string }> = {
  gain: { label: '嘉獎', cls: 'border-[#4a5a30] bg-[#26301a] text-[#b8d47a]' },
  loss: { label: '裁決', cls: 'border-[#5a3a2c] bg-[#2e1d14] text-[#e08a6a]' },
  level: { label: '升等', cls: 'border-[#8a6d2a] bg-[#3a2f1d] text-[#f0cd6b]' },
  quest: { label: '任務', cls: 'border-[#3a5a6b] bg-[#1a2e3a] text-[#8ac8e8]' },
  loot: { label: '戰利品', cls: 'border-[#6b4a8a] bg-[#2a1d3a] text-[#d0a8f0]' },
  boss: { label: '討伐', cls: 'border-[#8a6d2a] bg-[#3a2f1d] text-[#f0cd6b]' },
  system: { label: '公會', cls: 'border-[#4a3d28] bg-[#2a2115] text-[#a89a78]' },
}

export default function AdventureLog() {
  const { state } = useGuild()
  const [filter, setFilter] = useState<string>('all')
  const classes = state?.classes ?? []

  const logs = useMemo(() => (state?.logs ?? []).filter(l => filter === 'all' || l.classId === filter), [state, filter])

  const className = (id: string) => classes.find(c => c.id === id)?.name ?? ''

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-black text-[#f0e6c8]">
          <BookOpen size={22} className="text-[#d4a437]" /> 冒險日誌
        </h1>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <button onClick={() => setFilter('all')} className={cn('btn-ghost-dark px-3 py-1 text-xs', filter === 'all' && 'border-[#d4a437] text-[#f0cd6b]')}>全部</button>
          {classes.map(c => (
            <button key={c.id} onClick={() => setFilter(c.id)} className={cn('btn-ghost-dark px-3 py-1 text-xs', filter === c.id && 'border-[#d4a437] text-[#f0cd6b]')}>
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="guild-panel mx-auto max-w-2xl p-4 sm:p-6">
        {logs.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#8a7d5e]">這本日誌還沒有任何紀錄</div>
        ) : (
          <div className="relative space-y-3 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-[#3a2f1d]">
            {logs.map(l => {
              const k = KIND_STYLE[l.kind]
              return (
                <div key={l.id} className="relative flex gap-3 pl-5">
                  <span className={cn('absolute left-0 top-2 h-[9px] w-[9px] rounded-full border-2', k.cls)} />
                  <div className={cn('flex-1 rounded-lg border px-3.5 py-2.5', k.cls)}>
                    <div className="text-sm leading-snug">{l.text}</div>
                    <div className="mt-1 flex items-center gap-2 text-[10px] opacity-70">
                      <span>{new Date(l.ts).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                      {className(l.classId) && <span>· {className(l.classId)}</span>}
                      <span className="rounded-full border border-current px-1.5">{k.label}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
