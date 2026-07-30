import { useMemo, useState } from 'react'
import type { ClassRoom } from '@contracts/guild'
import { useGuild } from '@/store/guild'
import { X, UserPlus } from 'lucide-react'

interface Props {
  classRoom: ClassRoom
  onClose: () => void
}

export default function AddStudentsDialog({ classRoom, onClose }: Props) {
  const { addStudents } = useGuild()
  const [text, setText] = useState('')

  const names = useMemo(() => [...new Set(text.split(/[\n,，、\s]+/).map(n => n.trim()).filter(Boolean))], [text])

  const submit = () => {
    if (!names.length) return
    addStudents(classRoom.id, names)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="guild-panel rpg-frame relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#4a3d28] px-5 py-4">
          <div className="flex items-center gap-2">
            <UserPlus size={18} className="text-[#d4a437]" />
            <span className="text-lg font-black text-[#f0e6c8]">招募勇者 — {classRoom.name}</span>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-[#a89a78] hover:bg-[#3a2f1d]"><X size={18} /></button>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex items-center gap-3 rounded-xl border border-[#3a2f1d] bg-[#1a150e] p-3">
            <img src="/doll/base-oyster.webp" alt="小蚵人勇者" className="h-16 w-16 object-contain" />
            <div className="text-xs leading-relaxed text-[#a89a78]">
              所有學員都會以<b className="text-[#e8dcb8]">「小蚵人勇者」</b>的身分加入冒險，
              完成任務可獲得神器裝備，到「裝備衣櫃」自由穿搭！
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-bold text-[#c9b98a]">勇者名單（可用換行、逗號或空白分隔）</label>
            <textarea
              autoFocus
              value={text}
              onChange={e => setText(e.target.value)}
              rows={7}
              placeholder={'例如：\n小明 小華 美玲\n或每行一位'}
              className="w-full rounded-lg border border-[#4a3d28] bg-[#1a150e] px-3 py-2.5 text-sm text-[#f0e6c8] placeholder:text-[#6b5f45] focus:border-[#d4a437] focus:outline-none"
            />
            {names.length > 0 && <div className="mt-1 text-xs text-[#7a9e4e]">將招募 {names.length} 位勇者：{names.slice(0, 8).join('、')}{names.length > 8 ? '…' : ''}</div>}
          </div>

          <button onClick={submit} disabled={!names.length} className="btn-gold w-full py-2.5 text-base">
            ⚔️ 招募 {names.length > 0 ? `${names.length} 位勇者` : ''}入團
          </button>
        </div>
      </div>
    </div>
  )
}
