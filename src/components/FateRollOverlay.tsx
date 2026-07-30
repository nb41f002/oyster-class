import { useGuild } from '@/store/guild'

/** 命運一擲：判定時的加成骰動畫 */
export default function FateRollOverlay() {
  const { fateDisplay } = useGuild()
  if (!fateDisplay) return null
  const { roll, baseDelta, finalDelta, reason, count } = fateDisplay
  const isCrit = roll.mult >= 2

  return (
    <div className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center">
      <div className={`flex flex-col items-center gap-3 rounded-3xl border-2 px-10 py-8 backdrop-blur-md transition-all ${isCrit ? 'animate-glow border-[#f0cd6b] bg-[#2e2110]/95' : 'border-[#8a6d2a] bg-[#241d14]/95'}`}>
        <div className="text-xs font-bold tracking-widest text-[#a89a78]">✦ 命運一擲 · FATE ROLL ✦</div>
        <div className={`font-display animate-dice flex h-24 w-24 items-center justify-center rounded-2xl border-2 text-5xl font-black ${isCrit ? 'border-[#f0cd6b] bg-[#3a2f1d] text-[#f0cd6b] shadow-[0_0_24px_rgba(212,164,55,0.6)]' : 'border-[#4a3d28] bg-[#1a150e] text-[#e8dcb8]'}`}>
          {roll.die}
        </div>
        <div className={`text-lg font-black ${isCrit ? 'gold-text' : 'text-[#e8dcb8]'}`}>
          {roll.label} ×{roll.mult}
        </div>
        <div className="text-sm text-[#c9b98a]">
          【{reason}】{count > 1 ? `${count} 位勇者 ` : ''}
          <span className="font-display font-black text-[#b8d47a]">+{finalDelta} EXP</span>
          {finalDelta !== baseDelta && <span className="ml-1 text-xs text-[#8a7d5e] line-through">+{baseDelta}</span>}
        </div>
      </div>
    </div>
  )
}
