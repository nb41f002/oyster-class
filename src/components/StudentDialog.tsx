import { useState } from 'react'
import type { ClassRoom, Slot, Student } from '@contracts/guild'
import { getLevel, ITEMS, itemById, RARITY_STYLE, SLOT_LABEL } from '@contracts/guild'
import { useGuild } from '@/store/guild'
import BehaviorGrid from './BehaviorGrid'
import PaperDoll from './PaperDoll'
import LookEditor from './LookEditor'
import { cn } from '@/lib/utils'
import { X, Trash2, Check, Pencil } from 'lucide-react'

interface Props {
  classRoom: ClassRoom
  student: Student
  onClose: () => void
}

const SLOTS: Slot[] = ['head', 'handR', 'handL', 'back']

export default function StudentDialog({ classRoom, student, onClose }: Props) {
  const { award, equip, renameStudent, removeStudent } = useGuild()
  const [tab, setTab] = useState<'award' | 'look' | 'gear'>('award')
  const [editingName, setEditingName] = useState(false)
  const [name, setName] = useState(student.name)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const lv = getLevel(student.exp)
  const pct = Math.min(100, Math.round(((student.exp - lv.base) / (lv.next - lv.base)) * 100))
  const gearCount = Object.values(student.equipped).filter(Boolean).length

  const saveName = () => {
    if (name.trim()) renameStudent(classRoom.id, student.id, name.trim())
    setEditingName(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="guild-panel rpg-frame relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl" onClick={e => e.stopPropagation()}>
        {/* header */}
        <div className="relative flex flex-col items-center gap-3 border-b border-[#4a3d28] bg-gradient-to-b from-[#2e2517] to-transparent px-5 pb-4 pt-6">
          <button onClick={onClose} className="absolute right-3 top-3 rounded-lg p-1.5 text-[#a89a78] hover:bg-[#3a2f1d] hover:text-[#f0e6c8]">
            <X size={18} />
          </button>
          <div className="rpg-frame flex h-32 w-32 items-center justify-center rounded-2xl bg-gradient-to-b from-[#3a3226] to-[#241d14]" style={{ borderColor: classRoom.color }}>
            <PaperDoll equipped={student.equipped} look={student.look} className="w-[92%]" />
          </div>
          <div className="text-center">
            {editingName ? (
              <div className="flex items-center gap-1.5">
                <input
                  autoFocus
                  value={name}
                  onChange={e => setName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && saveName()}
                  className="w-36 rounded-lg border border-[#4a3d28] bg-[#1a150e] px-2 py-1 text-center text-lg font-bold text-[#f0e6c8] focus:border-[#d4a437] focus:outline-none"
                />
                <button onClick={saveName} className="rounded-lg bg-[#31401f] p-1.5 text-[#b8d47a]"><Check size={16} /></button>
              </div>
            ) : (
              <button onClick={() => { setName(student.name); setEditingName(true) }} className="group inline-flex items-center gap-1.5 text-xl font-black text-[#f0e6c8]">
                {student.name}
                <Pencil size={13} className="text-[#6b5f45] group-hover:text-[#d4a437]" />
              </button>
            )}
            <div className="mt-0.5 text-sm text-[#a89a78]">小蚵人勇者 · {classRoom.name}</div>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-display rounded-full border border-[#8a6d2a] bg-gradient-to-b from-[#f0cd6b] to-[#c99b2e] px-3 py-0.5 text-sm font-black text-[#2e2110]">
              Lv.{lv.lv}
            </span>
            <span className="text-sm font-bold text-[#d4a437]">{lv.title}</span>
          </div>
          <div className="w-full max-w-xs">
            <div className="exp-bar-track">
              <div className="exp-bar-fill" style={{ width: `${Math.max(pct, student.exp > 0 ? 4 : 0)}%` }} />
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-[#8a7d5e]">
              <span className="font-display font-bold text-[#c9b98a]">{student.exp} EXP</span>
              <span>距 Lv.{lv.lv + 1} 還差 {lv.next - student.exp}</span>
            </div>
          </div>
        </div>

        {/* tabs */}
        <div className="flex border-b border-[#4a3d28]">
          {([['award', '⚔️ 冒險判定'], ['look', '🎨 變裝'], ['gear', `🎒 神器${gearCount ? `（${gearCount}）` : ''}`]] as const).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={cn(
                'flex-1 border-b-2 py-2.5 text-sm font-bold transition-colors',
                tab === k ? 'border-[#d4a437] bg-[#2e2517] text-[#f0cd6b]' : 'border-transparent text-[#a89a78] hover:text-[#d8cba8]',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === 'award' && <BehaviorGrid onAward={(d, r) => award(classRoom.id, [student.id], d, r)} />}
          {tab === 'look' && <LookEditor classRoom={classRoom} student={student} />}
          {tab === 'gear' && (
            <div className="space-y-4">
              {student.unlocked.length === 0 && (
                <div className="rounded-xl border border-dashed border-[#4a3d28] p-4 text-center text-sm text-[#8a7d5e]">
                  背包還是空的。完成任務板的任務，就能把神器裝備帶回來！
                </div>
              )}
              {SLOTS.map(slot => {
                const equippedId = student.equipped[slot]
                const options = ITEMS.filter(i => i.slot === slot && student.unlocked.includes(i.id))
                return (
                  <div key={slot}>
                    <div className="mb-1.5 flex items-center gap-2 text-sm font-bold text-[#c9b98a]">
                      <span className="rounded-md border border-[#4a3d28] bg-[#1a150e] px-2 py-0.5 text-xs text-[#8a7d5e]">{SLOT_LABEL[slot]}</span>
                      {equippedId && <span className="text-[#f0cd6b]">{itemById(equippedId)?.name}</span>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => equip(classRoom.id, student.id, slot, null)}
                        className={cn(
                          'flex h-16 w-16 items-center justify-center rounded-xl border text-2xl transition-all active:scale-95',
                          !equippedId ? 'border-[#d4a437] bg-[#3a2f1d]' : 'border-[#4a3d28] bg-[#1f1912] text-[#6b5f45] hover:border-[#8a6d2a]',
                        )}
                        title="不裝備"
                      >
                        ∅
                      </button>
                      {options.map(item => {
                        const active = equippedId === item.id
                        const rs = RARITY_STYLE[item.rarity]
                        return (
                          <button
                            key={item.id}
                            onClick={() => equip(classRoom.id, student.id, slot, active ? null : item.id)}
                            className={cn(
                              'relative flex h-16 w-16 items-center justify-center rounded-xl border transition-all active:scale-95',
                              active ? 'border-[#d4a437] bg-[#3a2f1d] shadow-[0_0_10px_rgba(212,164,55,0.35)]' : 'border-[#4a3d28] bg-[#1f1912] hover:border-[#8a6d2a]',
                            )}
                            title={`${item.name}（${rs.label}）`}
                          >
                            <img src={item.img} alt={item.name} className="h-12 w-12 object-contain" />
                            <span className="absolute bottom-0.5 right-1 text-[8px] font-bold" style={{ color: rs.color }}>{rs.label}</span>
                          </button>
                        )
                      })}
                      {options.length === 0 && student.unlocked.length > 0 && (
                        <span className="self-center text-xs text-[#6b5f45]">此部位尚無裝備</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* footer */}
        <div className="flex items-center justify-between border-t border-[#4a3d28] px-5 py-3">
          <span className="text-xs text-[#6b5f45]">背包 {student.unlocked.length} 件戰利品</span>
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#e08a6a]">確定除名？</span>
              <button onClick={() => { removeStudent(classRoom.id, student.id); onClose() }} className="rounded-lg border border-[#6b3a2a] bg-[#3d2419] px-2.5 py-1 text-xs font-bold text-[#e8a98a]">
                確定
              </button>
              <button onClick={() => setConfirmDelete(false)} className="btn-ghost-dark px-2.5 py-1 text-xs">取消</button>
            </div>
          ) : (
            <button onClick={() => setConfirmDelete(true)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#8a6a5a] hover:text-[#e08a6a]">
              <Trash2 size={13} /> 從公會除名
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
