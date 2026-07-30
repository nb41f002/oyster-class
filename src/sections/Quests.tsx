import { useState } from 'react'
import { useGuild } from '@/store/guild'
import { ITEMS, itemById, npcById } from '@contracts/guild'
import { cn } from '@/lib/utils'
import { Scroll, Plus, X, Trash2, CheckCircle2, Dices, Gift } from 'lucide-react'
import MissionDrawDialog from '@/components/MissionDrawDialog'

export default function Quests() {
  const { state, addQuest, completeQuest, removeQuest } = useGuild()
  const classes = state?.classes ?? []
  const [showForm, setShowForm] = useState(false)
  const [drawClassId, setDrawClassId] = useState<string | null>(null)
  const [classId, setClassId] = useState('')
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [reward, setReward] = useState('30')
  const [loot, setLoot] = useState('')

  const active = state?.quests.filter(q => !q.done) ?? []
  const done = state?.quests.filter(q => q.done) ?? []
  const effectiveClassId = classId || classes[0]?.id || ''
  const drawClass = classes.find(c => c.id === drawClassId)

  const submit = () => {
    if (!title.trim() || !effectiveClassId) return
    addQuest(effectiveClassId, title.trim(), desc.trim(), Math.max(1, parseInt(reward, 10) || 30), { loot: loot || undefined })
    setTitle(''); setDesc(''); setLoot(''); setShowForm(false)
  }

  const className = (id: string) => classes.find(c => c.id === id)?.name ?? '未知隊伍'
  const classColor = (id: string) => classes.find(c => c.id === id)?.color ?? '#d4a437'

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-black text-[#f0e6c8]">
          <Scroll size={22} className="text-[#d4a437]" /> 公會任務板
        </h1>
        <div className="ml-auto flex gap-2">
          <button onClick={() => setShowForm(v => !v)} className="btn-ghost-dark">
            <Plus size={15} /> 自訂任務
          </button>
        </div>
      </div>
      <p className="-mt-3 text-sm text-[#8a7d5e]">用「抽卡派任務」抽出營隊專屬任務卡，達成時全隊獲得 EXP 與神器戰利品！</p>

      {/* draw entry per class */}
      <div className="grid gap-3 sm:grid-cols-2">
        {classes.map(c => (
          <button
            key={c.id}
            onClick={() => setDrawClassId(c.id)}
            className="guild-panel group flex items-center gap-3 p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#8a6d2a]"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#8a6d2a] bg-[#3a2f1d] text-[#f0cd6b] transition-transform group-hover:rotate-12">
              <Dices size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold text-[#f0e6c8]">為「{c.name}」抽卡派任務</span>
              <span className="block text-xs text-[#8a7d5e]">命運三骰 · NPC 任務卡 · 戰利品</span>
            </span>
            <Scroll size={16} className="text-[#6b5f45]" />
          </button>
        ))}
      </div>

      {showForm && (
        <div className="guild-panel rpg-frame space-y-3 p-5">
          <div className="flex flex-wrap gap-2">
            {classes.map(c => (
              <button
                key={c.id}
                onClick={() => setClassId(c.id)}
                className={cn('rounded-lg border px-3 py-1.5 text-sm font-bold transition-all', effectiveClassId === c.id ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#a89a78]')}
              >
                {c.name}
              </button>
            ))}
          </div>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="任務標題，例如：全隊安靜完成午餐、打掃教室閃閃發亮"
            className="w-full rounded-lg border border-[#4a3d28] bg-[#1a150e] px-3 py-2 text-sm text-[#f0e6c8] placeholder:text-[#6b5f45] focus:border-[#d4a437] focus:outline-none"
          />
          <textarea
            value={desc}
            onChange={e => setDesc(e.target.value)}
            placeholder="任務描述（可留空）"
            rows={2}
            className="w-full rounded-lg border border-[#4a3d28] bg-[#1a150e] px-3 py-2 text-sm text-[#f0e6c8] placeholder:text-[#6b5f45] focus:border-[#d4a437] focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm text-[#c9b98a]">全員獎勵 EXP</label>
            <input
              value={reward}
              onChange={e => setReward(e.target.value.replace(/[^0-9]/g, ''))}
              className="font-display w-24 rounded-lg border border-[#4a3d28] bg-[#1a150e] px-3 py-1.5 text-center text-sm font-bold text-[#f0cd6b] focus:border-[#d4a437] focus:outline-none"
            />
            <label className="flex items-center gap-1 text-sm text-[#c9b98a]"><Gift size={14} /> 戰利品</label>
            <select
              value={loot}
              onChange={e => setLoot(e.target.value)}
              className="rounded-lg border border-[#4a3d28] bg-[#1a150e] px-2 py-1.5 text-sm text-[#e8dcb8] focus:border-[#d4a437] focus:outline-none"
            >
              <option value="">無</option>
              {ITEMS.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
            <div className="flex-1" />
            <button onClick={() => setShowForm(false)} className="btn-ghost-dark">取消</button>
            <button onClick={submit} disabled={!title.trim()} className="btn-gold">張貼</button>
          </div>
        </div>
      )}

      {active.length === 0 && !showForm && (
        <div className="guild-panel flex flex-col items-center gap-3 py-14 text-center">
          <img src="/characters/judge.webp" alt="" className="h-24 w-24 object-contain opacity-90" />
          <div className="font-bold text-[#c9b98a]">任務板目前空空如也</div>
          <div className="max-w-sm text-sm text-[#8a7d5e]">點上方「抽卡派任務」，讓命運決定下一個挑戰——五感觀察、市集採買、說書發表都在卡池裡！</div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {active.map(q => {
          const npc = q.npcId ? npcById(q.npcId) : null
          const lootItem = q.loot ? itemById(q.loot) : undefined
          return (
            <div key={q.id} className="guild-panel relative overflow-hidden p-4">
              <div className="absolute inset-y-0 left-0 w-1.5" style={{ background: classColor(q.classId) }} />
              <div className="flex items-start gap-3 pl-2">
                {npc ? (
                  <img src={npc.img} alt={npc.name} className="h-12 w-12 shrink-0 object-contain" />
                ) : (
                  <Scroll size={20} className="mt-0.5 shrink-0 text-[#d4a437]" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[#f0e6c8]">
                    {q.title}
                    {q.titleEn && <span className="font-display ml-2 text-xs font-bold text-[#8a7d5e]">{q.titleEn}</span>}
                  </div>
                  {q.desc && <div className="mt-0.5 text-sm text-[#a89a78]">{q.desc}</div>}
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full border px-2 py-0.5" style={{ borderColor: classColor(q.classId), color: classColor(q.classId) }}>
                      {className(q.classId)}全員
                    </span>
                    <span className="font-display font-bold text-[#b8d47a]">+{q.reward} EXP</span>
                    {lootItem && (
                      <span className="flex items-center gap-1 rounded-full border border-[#8a6d2a] px-2 py-0.5 text-[#f0cd6b]">
                        <img src={lootItem.img} alt="" className="h-4 w-4 object-contain" /> {lootItem.name}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  <button onClick={() => completeQuest(q.id)} className="btn-gold px-2.5 py-1 text-xs">
                    <CheckCircle2 size={13} /> 達成！
                  </button>
                  <button onClick={() => removeQuest(q.id)} className="btn-ghost-dark px-2.5 py-1 text-xs">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {done.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-bold text-[#8a7d5e]">✅ 已完成的事蹟（{done.length}）</h2>
          <div className="grid gap-2 md:grid-cols-2">
            {done.map(q => (
              <div key={q.id} className="flex items-center gap-2 rounded-lg border border-[#2a2115] bg-[#1a150e]/60 px-3 py-2 text-sm text-[#6b5f45]">
                <CheckCircle2 size={14} className="shrink-0 text-[#5a7a3e]" />
                <span className="min-w-0 flex-1 truncate line-through">{q.title}</span>
                <span className="text-xs">{className(q.classId)}</span>
                <button onClick={() => removeQuest(q.id)} className="p-1 hover:text-[#e08a6a]"><X size={13} /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {drawClass && <MissionDrawDialog classRoom={drawClass} onClose={() => setDrawClassId(null)} />}
    </div>
  )
}
