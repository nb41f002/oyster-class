import { useMemo, useState } from 'react'
import type { ClassRoom, Mission } from '@contracts/guild'
import { MISSIONS, classIconImg, itemById, npcById } from '@contracts/guild'
import { useGuild, sfx } from '@/store/guild'
import { cn } from '@/lib/utils'
import { X, Dices, RefreshCw, Send } from 'lucide-react'

interface Props {
  classRoom: ClassRoom
  onClose: () => void
}

const DAYS = [
  { d: 0, label: '日常' },
  { d: 1, label: 'D1 覺醒' },
  { d: 2, label: 'D2 元素' },
  { d: 3, label: 'D3 市集' },
  { d: 4, label: 'D4 說書' },
  { d: 5, label: 'D5 逆襲' },
]

export default function MissionDrawDialog({ classRoom, onClose }: Props) {
  const { addQuest, state } = useGuild()
  const [day, setDay] = useState(state?.day ?? 0)
  const [phase, setPhase] = useState<'idle' | 'rolling' | 'drawn'>('idle')
  const [dice, setDice] = useState<[number, number, number]>([1, 1, 1])
  const [card, setCard] = useState<Mission | null>(null)

  const pool = useMemo(
    () => (day === 0 ? MISSIONS.filter(m => m.day === 0) : MISSIONS.filter(m => m.day === day || m.day === 0)),
    [day],
  )

  const draw = () => {
    if (phase === 'rolling') return
    sfx.dice()
    setPhase('rolling')
    setCard(null)
    let ticks = 0
    const iv = setInterval(() => {
      setDice([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)])
      ticks++
      if (ticks > 9) {
        clearInterval(iv)
        const m = pool[Math.floor(Math.random() * pool.length)]
        setDice([m.stars + 2, MISSIONS.indexOf(m) % 6 + 1, Math.min(6, Math.ceil(m.maxExp / 20))])
        setCard(m)
        setPhase('drawn')
        sfx.quest()
      }
    }, 70)
  }

  const send = () => {
    if (!card) return
    addQuest(classRoom.id, card.title, card.desc, card.maxExp, { titleEn: card.titleEn, loot: card.loot, npcId: card.npcId })
    onClose()
  }

  const npc = card ? npcById(card.npcId) : null
  const loot = card?.loot ? itemById(card.loot) : undefined

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
      <div className="relative w-full max-w-md" onClick={e => e.stopPropagation()}>
        {/* header */}
        <div className="guild-panel mb-3 flex items-center gap-3 px-4 py-3">
          <img src={classIconImg(classRoom.iconJobId)} alt="" className="h-10 w-10 object-contain" />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] text-[#8a7d5e]">Now Rolling For ·</div>
            <div className="truncate font-black text-[#f0e6c8]">{classRoom.name}</div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-[#a89a78] hover:bg-[#3a2f1d]"><X size={18} /></button>
        </div>

        {/* day filter */}
        <div className="mb-3 flex flex-wrap gap-1.5">
          {DAYS.map(({ d, label }) => (
            <button
              key={d}
              onClick={() => { setDay(d); setPhase('idle'); setCard(null) }}
              className={cn('rounded-lg border px-2.5 py-1 text-xs font-bold transition-all', day === d ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] bg-[#241d14] text-[#a89a78]')}
            >
              {label}
            </button>
          ))}
        </div>

        {/* fate dice */}
        <div className="guild-panel rpg-frame mb-3 rounded-2xl p-4">
          <div className="mb-2 text-center text-xs font-bold tracking-widest text-[#8a7d5e]">✦ 命運降臨 · FATE CAST ✦</div>
          <div className="flex items-center justify-center gap-3">
            {(['難度', 'NPC', 'XP'] as const).map((label, i) => (
              <div key={label} className="flex flex-col items-center gap-1">
                <div
                  className={cn(
                    'font-display flex h-14 w-14 items-center justify-center rounded-xl border-2 text-2xl font-black transition-all',
                    phase === 'rolling' && 'animate-dice',
                    i === 0 ? 'border-[#a8553a] bg-[#2e1d14] text-[#e08a6a]' : i === 1 ? 'border-[#8a6d2a] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a5a30] bg-[#26301a] text-[#b8d47a]',
                  )}
                >
                  {phase === 'idle' ? '?' : dice[i]}
                </div>
                <span className="text-[10px] text-[#8a7d5e]">{label}</span>
              </div>
            ))}
          </div>
          {phase === 'idle' && (
            <button onClick={draw} className="btn-gold mt-3 w-full py-2.5 text-base">
              <Dices size={17} /> 抽卡 Roll！
            </button>
          )}
        </div>

        {/* mission card */}
        {phase === 'drawn' && card && npc && (
          <div className="scroll-paper relative overflow-hidden rounded-2xl border-2 border-[#8a6d2a] shadow-[0_0_24px_rgba(212,164,55,0.35)]">
            <div className="flex items-center justify-between bg-[#8a2f2a] px-4 py-2 text-[#f5e9d0]">
              <span className="text-xs font-black tracking-widest">{card.day === 0 ? '日常任務' : `DAY ${card.day}`}</span>
              <span className="text-xs font-black tracking-widest">{card.boss ? '★★★ BOSS' : '★'.repeat(card.stars)}</span>
            </div>
            <div className="p-4">
              <div className="mb-3 flex items-center gap-3">
                <img src={npc.img} alt={npc.name} className="h-14 w-14 shrink-0 object-contain" />
                <div>
                  <div className="text-xs italic text-[#7a5c3a]">「{npc.lines[Math.floor(Math.random() * npc.lines.length)]}」</div>
                  <div className="text-sm font-black text-[#4a3018]">{npc.name} <span className="font-display text-xs font-bold text-[#8a6d3a]">{npc.nameEn}</span></div>
                </div>
              </div>
              <div className="text-center">
                <div className="text-xl font-black text-[#8a2f2a]">{card.title}</div>
                <div className="font-display text-xs font-bold tracking-widest text-[#8a6d3a]">✦ {card.titleEn} ✦</div>
              </div>
              <p className="mt-2 text-center text-sm leading-relaxed text-[#5a4426]">{card.desc}</p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="rounded-lg border border-[#b8933a] bg-[#f0cd6b]/40 px-3 py-1 text-xs font-black text-[#7a5c10]">
                  MAX EXP <span className="font-display text-sm">+{card.maxExp}</span>
                </span>
                {loot && (
                  <span className="flex items-center gap-1.5 rounded-lg border border-[#b8933a] bg-[#f0cd6b]/40 px-3 py-1 text-xs font-black text-[#7a5c10]">
                    <img src={loot.img} alt="" className="h-5 w-5 object-contain" /> LOOT {loot.name}
                  </span>
                )}
              </div>
            </div>
            <div className="flex gap-2 border-t border-[#c9b183] bg-[#e2d0a8]/60 p-3">
              <button onClick={draw} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#8a7d5e] bg-[#f3e9d0] py-2 text-sm font-bold text-[#5a4a2e] transition-all hover:bg-[#e8dcb8] active:scale-95">
                <RefreshCw size={14} /> 再抽
              </button>
              <button onClick={send} className="btn-gold flex-[2] py-2 text-base">
                <Send size={15} /> 派出任務 · Send Quest
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
