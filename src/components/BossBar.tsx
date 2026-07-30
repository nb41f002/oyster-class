import { useGuild } from '@/store/guild'
import { BOSS_TITLES, bossPhase } from '@contracts/guild'
import { cn } from '@/lib/utils'

interface Props {
  compact?: boolean
}

/** 金湯匙御廚討伐血條：全公會正向 EXP 會削弱 BOSS */
export default function BossBar({ compact }: Props) {
  const { state } = useGuild()
  if (!state) return null
  const boss = state.boss
  const day = state.day
  const battle = BOSS_TITLES[day] ?? BOSS_TITLES[5]
  const isFinal = day >= 5
  const ratio = boss.maxHp > 0 ? boss.hp / boss.maxHp : 0
  const pct = Math.round(ratio * 100)
  const phase = bossPhase(boss)

  if (boss.defeated) {
    return (
      <div className={cn('guild-panel relative overflow-hidden border-[#8a6d2a] p-4', compact && 'p-3')}>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,164,55,0.18),transparent_70%)]" />
        <div className="relative flex items-center gap-3">
          <img src="/characters/golden-chef.webp" alt="金湯匙御廚" className={cn('object-contain opacity-80', compact ? 'h-12 w-12' : 'h-16 w-16')} />
          <div>
            <div className={cn('font-black text-[#f0cd6b]', compact ? 'text-sm' : 'text-lg')}>
              {isFinal ? '👑 御廚已被感化！' : `🏆 DAY ${day}【${battle.title}】勝利！`}
            </div>
            <div className="text-xs leading-relaxed text-[#c9b98a]">
              {isFinal ? '「家鄉的味道，才是最頂級的美味。」全公會獲得傳說神器【金湯匙】！' : '今日討伐成功！明天御廚會帶著新花樣回來——繼續集氣！'}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('guild-panel relative overflow-hidden p-4', compact && 'p-3')}>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_50%,rgba(168,85,58,0.12),transparent_60%)]" />
      <div className="relative flex items-center gap-3">
        <img src="/characters/golden-chef.webp" alt="金湯匙御廚" className={cn('object-contain drop-shadow', compact ? 'h-14 w-14' : 'h-20 w-20')} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className={cn('font-black text-[#f0e6c8]', compact ? 'text-sm' : 'text-base')}>
              ⚔️ DAY {day}【{battle.title}】金湯匙御廚
            </span>
            <span className="font-display shrink-0 text-sm font-black text-[#e08a6a]">
              {boss.hp} / {boss.maxHp}
            </span>
          </div>
          <div className={cn('exp-bar-track mt-1.5', compact ? 'h-3' : 'h-4')}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${Math.max(pct, 1)}%`,
                background: 'linear-gradient(90deg, #8a2f2a, #c96f4a, #e08a6a)',
                boxShadow: '0 0 10px rgba(200,110,70,0.6)',
              }}
            />
          </div>
          {!compact && <div className="mt-1.5 truncate text-xs italic text-[#a89a78]">{phase.text}</div>}
          {!compact && <div className="mt-0.5 text-[11px] text-[#6b5f45]">每當勇者獲得 EXP，御廚就會被削弱——今天內打倒他！</div>}
        </div>
      </div>
    </div>
  )
}
