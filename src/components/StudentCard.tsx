import { useEffect, useRef, useState } from 'react'
import type { Student } from '@contracts/guild'
import { getLevel } from '@contracts/guild'
import PaperDoll from './PaperDoll'
import { cn } from '@/lib/utils'

interface FloatText { id: number; delta: number }

interface Props {
  student: Student
  accent?: string
  selected?: boolean
  selectMode?: boolean
  onClick: () => void
}

export default function StudentCard({ student, accent = '#d4a437', selected, selectMode, onClick }: Props) {
  const lv = getLevel(student.exp)
  const pct = Math.min(100, Math.round(((student.exp - lv.base) / (lv.next - lv.base)) * 100))
  const [floats, setFloats] = useState<FloatText[]>([])
  const prevExp = useRef(student.exp)

  useEffect(() => {
    const d = student.exp - prevExp.current
    prevExp.current = student.exp
    if (d !== 0) {
      const id = Date.now() + Math.random()
      setFloats(f => [...f, { id, delta: d }])
      setTimeout(() => setFloats(f => f.filter(x => x.id !== id)), 1200)
    }
  }, [student.exp])

  return (
    <button
      onClick={onClick}
      className={cn(
        'guild-panel group relative flex w-full flex-col items-center gap-2 p-4 pt-5 text-center transition-all hover:-translate-y-1 hover:border-[#8a6d2a] hover:shadow-xl hover:shadow-black/50',
        selectMode && selected && 'border-[#d4a437] ring-2 ring-[#d4a437]/60',
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex flex-col items-center">
        {floats.map(f => (
          <span
            key={f.id}
            className={cn('animate-float-up font-display text-2xl font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]', f.delta >= 0 ? 'text-[#b8d47a]' : 'text-[#e08a6a]')}
          >
            {f.delta >= 0 ? `+${f.delta}` : f.delta}
          </span>
        ))}
      </div>

      {selectMode && (
        <span
          className={cn(
            'absolute right-2.5 top-2.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border text-[11px] font-black',
            selected ? 'border-[#d4a437] bg-[#d4a437] text-[#2e2110]' : 'border-[#6b5736] text-transparent',
          )}
        >
          ✓
        </span>
      )}

      <div className="relative w-24">
        <div
          className="rpg-frame relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-[#3a3226] to-[#241d14] transition-transform group-hover:scale-105"
          style={{ borderColor: accent }}
        >
          <PaperDoll equipped={student.equipped} look={student.look} className="w-[88%]" />
        </div>
        <span
          className="font-display absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold text-[#2e2110] shadow"
          style={{ background: 'linear-gradient(180deg,#f0cd6b,#c99b2e)', borderColor: '#8a6d2a' }}
        >
          Lv.{lv.lv}
        </span>
      </div>

      <div className="mt-1.5 w-full">
        <div className="truncate text-base font-bold text-[#f0e6c8]">{student.name}</div>
        <div className="truncate text-xs text-[#a89a78]">{lv.title}</div>
      </div>

      <div className="w-full">
        <div className="exp-bar-track">
          <div className={cn('exp-bar-fill', student.exp === 0 && 'low')} style={{ width: `${Math.max(pct, student.exp > 0 ? 4 : 0)}%` }} />
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-[#8a7d5e]">
          <span className="font-display font-bold text-[#c9b98a]">{student.exp} EXP</span>
          <span>下一級 {lv.next}</span>
        </div>
      </div>
    </button>
  )
}
