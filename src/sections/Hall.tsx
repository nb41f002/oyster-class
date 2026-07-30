import { useMemo } from 'react'
import { useGuild } from '@/store/guild'
import { CAMP_DAYS, classIconImg, getLevel } from '@contracts/guild'
import PaperDoll from '@/components/PaperDoll'
import BossBar from '@/components/BossBar'
import { cn } from '@/lib/utils'
import { Crown, Map, Scroll, Sparkles, Swords } from 'lucide-react'

interface Props {
  onOpenClass: (classId: string) => void
  onOpenLog: () => void
}

export default function Hall({ onOpenClass, onOpenLog }: Props) {
  const { state, setDay } = useGuild()

  const allStudents = useMemo(
    () =>
      (state?.classes ?? []).flatMap(c =>
        (state?.students[c.id] ?? []).map(s => ({ ...s, className: c.name, color: c.color })),
      ),
    [state],
  )
  const top3 = [...allStudents].sort((a, b) => b.exp - a.exp).slice(0, 3)
  const totalExp = allStudents.reduce((s, x) => s + x.exp, 0)
  const activeQuests = state?.quests.filter(q => !q.done).length ?? 0
  const todayLogs = state?.logs.filter(l => new Date(l.ts).toDateString() === new Date().toDateString()).length ?? 0

  return (
    <div className="space-y-6">
      {/* welcome banner */}
      <div className="guild-panel relative overflow-hidden p-6">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(212,164,55,0.12),transparent_60%)]" />
        <div className="relative flex flex-wrap items-center gap-5">
          <img src="/characters/guild-master.webp" alt="公會長" className="h-28 w-28 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.7)]" />
          <div className="min-w-0 flex-1">
            <div className="font-display gold-text text-3xl font-black tracking-wide">FOODIE GUILD</div>
            <h1 className="mt-1 text-2xl font-black text-[#f0e6c8]">美食勇者冒險公會</h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-[#a89a78]">
              金湯匙御廚霸佔了傳說食譜！帶領小蚵人勇者們完成任務、收集神器、升等晉升，
              五天之內重現小蚵人傳說。點擊學員卡片進行「冒險判定」，到任務板「抽卡派任務」！
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-center">
            {[
              { icon: <Swords size={16} />, label: '在冊勇者', value: allStudents.length },
              { icon: <Sparkles size={16} />, label: '全公會 EXP', value: totalExp },
              { icon: <Scroll size={16} />, label: '進行中任務', value: activeQuests },
              { icon: <Crown size={16} />, label: '今日判定', value: todayLogs },
            ].map((s, i) => (
              <div key={i} className="rounded-xl border border-[#4a3d28] bg-[#1f1912] px-4 py-2.5">
                <div className="flex items-center justify-center gap-1.5 text-[#8a7d5e]">{s.icon}<span className="text-[11px]">{s.label}</span></div>
                <div className="font-display mt-0.5 text-xl font-black text-[#f0cd6b]">{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 營隊進程 + BOSS 討伐 */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="guild-panel p-4">
          <div className="mb-3 flex items-center gap-2">
            <Map size={17} className="text-[#d4a437]" />
            <span className="font-black text-[#e8dcb8]">冒險進程</span>
            <div className="ml-auto flex gap-1">
              {CAMP_DAYS.map(d => (
                <button
                  key={d.day}
                  onClick={() => setDay(d.day)}
                  className={cn(
                    'font-display h-7 w-7 rounded-lg border text-xs font-black transition-all',
                    state?.day === d.day ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#8a7d5e] hover:text-[#d8cba8]',
                  )}
                  title={`DAY ${d.day} ${d.title}`}
                >
                  {d.day}
                </button>
              ))}
            </div>
          </div>
          {(() => {
            const cur = CAMP_DAYS.find(d => d.day === (state?.day ?? 1)) ?? CAMP_DAYS[0]
            return (
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-xs font-black tracking-widest text-[#8a7d5e]">DAY {cur.day}</span>
                  <span className="text-lg font-black text-[#f0e6c8]">{cur.title}</span>
                  <span className="font-display text-xs font-bold text-[#8a7d5e]">{cur.titleEn}</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#a89a78]">{cur.story}</p>
                <p className="mt-2 text-[11px] text-[#6b5f45]">切換天數後，「抽卡派任務」會預設抽出當天的任務卡。</p>
              </div>
            )
          })()}
        </div>
        <BossBar />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* class cards */}
        <div className="space-y-4 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-lg font-black text-[#e8dcb8]">
            <Swords size={18} className="text-[#d4a437]" /> 冒險隊伍
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {(state?.classes ?? []).map(c => {
              const students = state?.students[c.id] ?? []
              const total = students.reduce((s, x) => s + x.exp, 0)
              const iconImg = classIconImg(c.iconJobId)
              const mvp = students.length ? [...students].sort((a, b) => b.exp - a.exp)[0] : null
              return (
                <button
                  key={c.id}
                  onClick={() => onOpenClass(c.id)}
                  className="guild-panel group relative overflow-hidden p-4 text-left transition-all hover:-translate-y-1 hover:border-[#8a6d2a]"
                >
                  <div className="absolute inset-0 opacity-15" style={{ background: `radial-gradient(ellipse at 80% 20%, ${c.color}, transparent 65%)` }} />
                  <div className="relative flex items-center gap-3">
                    <img src={iconImg} alt={c.name} className="h-16 w-16 object-contain drop-shadow transition-transform group-hover:scale-110" />
                    <div className="min-w-0">
                      <div className="truncate text-lg font-black text-[#f0e6c8]">{c.name}</div>
                      <div className="text-xs text-[#8a7d5e]">{c.subtitle}</div>
                    </div>
                  </div>
                  <div className="relative mt-3 flex items-center justify-between text-xs text-[#a89a78]">
                    <span>⚔️ {students.length} 位勇者</span>
                    <span className="font-display font-bold text-[#f0cd6b]">{total} EXP</span>
                  </div>
                  {mvp && (
                    <div className="relative mt-1.5 truncate text-[11px] text-[#7a9e4e]">
                      👑 MVP：{mvp.name} · Lv.{getLevel(mvp.exp).lv} {getLevel(mvp.exp).title}
                    </div>
                  )}
                </button>
              )
            })}
          </div>

          {/* top 3 podium */}
          <h2 className="flex items-center gap-2 pt-2 text-lg font-black text-[#e8dcb8]">
            <Crown size={18} className="text-[#d4a437]" /> 名人堂
          </h2>
          {top3.length === 0 ? (
            <div className="guild-panel p-6 text-center text-sm text-[#8a7d5e]">
              尚未有勇者留下傳說。到隊伍中招募學員、開始頒發 EXP 吧！
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {top3.map((s, i) => {
                const lv = getLevel(s.exp)
                return (
                  <div key={s.id} className="guild-panel relative flex flex-col items-center gap-1.5 p-4 pt-5 text-center">
                    <span className={`font-display absolute left-3 top-2.5 z-10 text-2xl font-black ${i === 0 ? 'text-[#f0cd6b]' : i === 1 ? 'text-[#c8c8d0]' : 'text-[#c98d5a]'}`}>
                      {['Ⅰ', 'Ⅱ', 'Ⅲ'][i]}
                    </span>
                    <PaperDoll equipped={s.equipped} look={s.look} className="w-24" />
                    <div className="font-bold text-[#f0e6c8]">{s.name}</div>
                    <div className="text-xs text-[#8a7d5e]">{s.className}</div>
                    <div className="font-display rounded-full border border-[#8a6d2a] bg-[#2e2110] px-2.5 py-0.5 text-xs font-bold text-[#f0cd6b]">
                      Lv.{lv.lv} · {s.exp} EXP
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* recent log */}
        <div className="space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-black text-[#e8dcb8]">
            <Scroll size={18} className="text-[#d4a437]" /> 最新冒險事蹟
          </h2>
          <div className="guild-panel max-h-[480px] space-y-2 overflow-y-auto p-3">
            {(state?.logs ?? []).slice(0, 20).map(l => (
              <div key={l.id} className="rounded-lg border border-[#3a2f1d] bg-[#1f1912] px-3 py-2 text-[13px] leading-snug text-[#c9b98a]">
                {l.text}
                <div className="mt-0.5 text-[10px] text-[#6b5f45]">
                  {new Date(l.ts).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))}
            <button onClick={onOpenLog} className="btn-ghost-dark w-full py-2 text-xs">
              翻閱完整冒險日誌 →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
