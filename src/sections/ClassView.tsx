import { useMemo, useState } from 'react'
import type { ClassRoom } from '@contracts/guild'
import { useGuild } from '@/store/guild'
import { classIconImg, itemById, npcById } from '@contracts/guild'
import StudentCard from '@/components/StudentCard'
import StudentDialog from '@/components/StudentDialog'
import AddStudentsDialog from '@/components/AddStudentsDialog'
import MissionDrawDialog from '@/components/MissionDrawDialog'
import BehaviorGrid from '@/components/BehaviorGrid'
import { cn } from '@/lib/utils'
import { UserPlus, X, CheckSquare, Square, Settings2, Dices, Scroll, CheckCircle2 } from 'lucide-react'

interface Props {
  classRoom: ClassRoom
  onRename: () => void
}

export default function ClassView({ classRoom, onRename }: Props) {
  const { state, award, completeQuest } = useGuild()
  const students = useMemo(
    () => [...(state?.students[classRoom.id] ?? [])].sort((a, b) => b.exp - a.exp),
    [state, classRoom.id],
  )
  const [openStudentId, setOpenStudentId] = useState<string | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [showDraw, setShowDraw] = useState(false)
  const [selectMode, setSelectMode] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [showGroupAward, setShowGroupAward] = useState(false)

  const iconImg = classIconImg(classRoom.iconJobId)
  const totalExp = students.reduce((s, x) => s + x.exp, 0)
  const openStudent = students.find(s => s.id === openStudentId)
  const classQuests = (state?.quests ?? []).filter(q => q.classId === classRoom.id && !q.done)

  const toggleSelect = (id: string) =>
    setSelected(sel => (sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]))

  const onCardClick = (id: string) => {
    if (selectMode) toggleSelect(id)
    else setOpenStudentId(id)
  }

  return (
    <div className="space-y-5">
      {/* header banner */}
      <div className="guild-panel relative overflow-hidden p-5">
        <div className="absolute inset-0 opacity-20" style={{ background: `radial-gradient(ellipse at 15% 50%, ${classRoom.color}66, transparent 60%)` }} />
        <div className="relative flex flex-wrap items-center gap-4">
          <div className="rpg-frame flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-[#3a3226] to-[#1f1912]" style={{ borderColor: classRoom.color }}>
            <img src={iconImg} alt={classRoom.name} className="h-16 w-16 object-contain" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-2xl font-black text-[#f0e6c8]">{classRoom.name}</h1>
              <button onClick={onRename} className="rounded-lg p-1 text-[#6b5f45] hover:bg-[#3a2f1d] hover:text-[#d4a437]" title="編輯隊伍">
                <Settings2 size={16} />
              </button>
            </div>
            <div className="mt-0.5 text-sm text-[#a89a78]">{classRoom.subtitle || '冒險小隊'}</div>
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-[#8a7d5e]">
              <span>⚔️ {students.length} 位勇者</span>
              <span className="font-display">✦ 隊伍總 EXP {totalExp}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setShowDraw(true)} className="btn-gold">
              <Scroll size={15} /> 抽卡派任務
            </button>
            <button onClick={() => setShowAdd(true)} className="btn-ghost-dark">
              <UserPlus size={15} /> 招募勇者
            </button>
            <button
              onClick={() => { setSelectMode(v => !v); setSelected([]) }}
              className={cn('btn-ghost-dark', selectMode && 'border-[#d4a437] text-[#f0cd6b]')}
            >
              {selectMode ? <CheckSquare size={15} /> : <Square size={15} />} 多選判定
            </button>
          </div>
        </div>
      </div>

      {/* multi-select action bar */}
      {selectMode && (
        <div className="guild-panel sticky top-3 z-30 flex flex-wrap items-center gap-2 border-[#8a6d2a] p-3">
          <span className="text-sm font-bold text-[#f0cd6b]">已選 {selected.length} 位</span>
          <button
            onClick={() => setSelected(selected.length === students.length ? [] : students.map(s => s.id))}
            className="btn-ghost-dark px-2.5 py-1 text-xs"
          >
            {selected.length === students.length ? '取消全選' : '全選'}
          </button>
          <div className="flex-1" />
          <button onClick={() => setShowGroupAward(true)} disabled={!selected.length} className="btn-gold">
            <Dices size={15} /> 集體判定
          </button>
          <button onClick={() => { setSelectMode(false); setSelected([]) }} className="btn-ghost-dark">
            <X size={15} /> 結束
          </button>
        </div>
      )}

      {/* 進行中任務條：一鍵達成，不用切頁 */}
      {classQuests.length > 0 && (
        <div className="space-y-2">
          {classQuests.map(q => {
            const npc = q.npcId ? npcById(q.npcId) : null
            const lootItem = q.loot ? itemById(q.loot) : undefined
            return (
              <div key={q.id} className="guild-panel flex items-center gap-3 border-[#8a6d2a] p-3">
                {npc && <img src={npc.img} alt={npc.name} className="h-10 w-10 shrink-0 object-contain" />}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-[#f0e6c8]">
                    📜 {q.title}
                    {q.titleEn && <span className="font-display ml-2 text-[11px] font-bold text-[#8a7d5e]">{q.titleEn}</span>}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#8a7d5e]">
                    <span className="font-display font-bold text-[#b8d47a]">全員 +{q.reward} EXP</span>
                    {lootItem && (
                      <span className="flex items-center gap-1 text-[#f0cd6b]">
                        <img src={lootItem.img} alt="" className="h-4 w-4 object-contain" /> {lootItem.name}
                      </span>
                    )}
                  </div>
                </div>
                <button onClick={() => completeQuest(q.id)} className="btn-gold shrink-0 px-3 py-2 text-sm">
                  <CheckCircle2 size={15} /> 達成！
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* student grid */}
      {students.length === 0 ? (
        <EmptyClass onAdd={() => setShowAdd(true)} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {students.map(s => (
            <StudentCard
              key={s.id}
              student={s}
              accent={classRoom.color}
              selectMode={selectMode}
              selected={selected.includes(s.id)}
              onClick={() => onCardClick(s.id)}
            />
          ))}
        </div>
      )}

      {openStudent && <StudentDialog classRoom={classRoom} student={openStudent} onClose={() => setOpenStudentId(null)} />}
      {showAdd && <AddStudentsDialog classRoom={classRoom} onClose={() => setShowAdd(false)} />}
      {showDraw && <MissionDrawDialog classRoom={classRoom} onClose={() => setShowDraw(false)} />}

      {showGroupAward && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowGroupAward(false)}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div className="guild-panel rpg-frame relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#4a3d28] px-5 py-4">
              <span className="text-lg font-black text-[#f0e6c8]">⚔️ 集體判定（{selected.length} 位勇者）</span>
              <button onClick={() => setShowGroupAward(false)} className="rounded-lg p-1.5 text-[#a89a78] hover:bg-[#3a2f1d]"><X size={18} /></button>
            </div>
            <div className="p-5">
              <BehaviorGrid
                onAward={(d, r) => {
                  award(classRoom.id, selected, d, r)
                  setShowGroupAward(false)
                  setSelectMode(false)
                  setSelected([])
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function EmptyClass({ onAdd }: { onAdd: () => void }) {
  return (
    <button onClick={onAdd} className="guild-panel group flex w-full flex-col items-center gap-4 border-dashed py-16 transition-all hover:border-[#8a6d2a]">
      <img src="/doll/base-oyster.webp" alt="小蚵人勇者" className="h-28 w-28 object-contain opacity-90 transition-transform group-hover:-translate-y-1" />
      <div className="text-lg font-bold text-[#c9b98a]">這支隊伍還沒有勇者</div>
      <div className="max-w-sm text-sm text-[#8a7d5e]">點擊這裡或上方「招募勇者」，貼上學員名單，小蚵人勇者們立刻成軍！</div>
    </button>
  )
}
