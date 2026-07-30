import { useState } from 'react'
import { POSITIVE_BEHAVIORS, NEGATIVE_BEHAVIORS } from '@contracts/guild'
import { useGuild } from '@/store/guild'
import { cn } from '@/lib/utils'
import { Dices } from 'lucide-react'

interface Props {
  onAward: (delta: number, reason: string) => void
}

export default function BehaviorGrid({ onAward }: Props) {
  const { fateEnabled, setFateEnabled } = useGuild()
  const [custom, setCustom] = useState('')
  const [customReason, setCustomReason] = useState('')

  const applyCustom = (sign: 1 | -1) => {
    const v = Math.abs(parseInt(custom, 10))
    if (!v) return
    onAward(sign * v, customReason.trim() || '自訂判定')
    setCustom('')
    setCustomReason('')
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#b8d47a]">
          <span className="h-px flex-1 bg-[#3d4a2a]" /> 公會嘉獎 <span className="h-px flex-1 bg-[#3d4a2a]" />
          <button
            onClick={() => setFateEnabled(!fateEnabled)}
            className={cn(
              'flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition-all',
              fateEnabled ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#6b5f45]',
            )}
            title="給分時自動擲骰：1-3 正常、4-5 ×1.5、6 暴擊 ×2"
          >
            <Dices size={11} /> 命運一擲 {fateEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {POSITIVE_BEHAVIORS.map(b => (
            <button
              key={b.id}
              onClick={() => onAward(b.exp, b.label)}
              className="flex items-center gap-2 rounded-lg border border-[#4a5a30] bg-[#26301a] px-2.5 py-2 text-left text-sm text-[#dce8c4] transition-all hover:border-[#7a9e4e] hover:bg-[#31401f] active:scale-95"
            >
              <span className="text-lg">{b.icon}</span>
              <span className="flex-1 font-medium">{b.label}</span>
              <span className="font-display text-xs font-black text-[#b8d47a]">+{b.exp}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#e08a6a]">
          <span className="h-px flex-1 bg-[#4a3028]" /> 判官裁決 <span className="h-px flex-1 bg-[#4a3028]" />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {NEGATIVE_BEHAVIORS.map(b => (
            <button
              key={b.id}
              onClick={() => onAward(b.exp, b.label)}
              className="flex items-center gap-2 rounded-lg border border-[#5a3a2c] bg-[#2e1d14] px-2.5 py-2 text-left text-sm text-[#e8cdbb] transition-all hover:border-[#a8553a] hover:bg-[#3d2419] active:scale-95"
            >
              <span className="text-lg">{b.icon}</span>
              <span className="flex-1 font-medium">{b.label}</span>
              <span className="font-display text-xs font-black text-[#e08a6a]">{b.exp}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#c9b98a]">
          <span className="h-px flex-1 bg-[#4a3d28]" /> 自由判定 <span className="h-px flex-1 bg-[#4a3d28]" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={customReason}
            onChange={e => setCustomReason(e.target.value)}
            placeholder="判定事由（可留空）"
            className="min-w-0 flex-1 rounded-lg border border-[#4a3d28] bg-[#1a150e] px-3 py-2 text-sm text-[#f0e6c8] placeholder:text-[#6b5f45] focus:border-[#d4a437] focus:outline-none"
          />
          <input
            value={custom}
            onChange={e => setCustom(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="EXP"
            inputMode="numeric"
            className="font-display w-20 rounded-lg border border-[#4a3d28] bg-[#1a150e] px-3 py-2 text-center text-sm font-bold text-[#f0e6c8] placeholder:text-[#6b5f45] focus:border-[#d4a437] focus:outline-none"
          />
          <button onClick={() => applyCustom(1)} disabled={!custom} className={cn('btn-gold', !custom && 'opacity-40')}>
            ＋給予
          </button>
          <button
            onClick={() => applyCustom(-1)}
            disabled={!custom}
            className="inline-flex items-center justify-center rounded-lg border border-[#6b3a2a] bg-[#3d2419] px-3 py-1.5 text-sm font-bold text-[#e8a98a] transition-all hover:bg-[#4d2c1e] active:scale-95 disabled:opacity-40"
          >
            －扣除
          </button>
        </div>
      </div>
    </div>
  )
}
