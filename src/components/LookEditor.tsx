import type { ClassRoom, DollLook, Student } from '@contracts/guild'
import { SKINS, SHELL_COLORS, EYES, MOUTHS, BLUSHES, randomLook } from '@contracts/guild'
import { useGuild } from '@/store/guild'
import { cn } from '@/lib/utils'
import { Dices } from 'lucide-react'

interface Props {
  classRoom: ClassRoom
  student: Student
}

export default function LookEditor({ classRoom, student }: Props) {
  const { setLook } = useGuild()
  const look = student.look

  const update = (patch: Partial<DollLook>) => {
    setLook(classRoom.id, student.id, { ...look, ...patch })
  }

  const OptionRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div>
      <div className="mb-1.5 text-sm font-bold text-[#c9b98a]">{label}</div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )

  const optBtn = (active: boolean, onClick: () => void, content: React.ReactNode, title?: string) => (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        'rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-all active:scale-95',
        active ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] bg-[#1f1912] text-[#a89a78] hover:border-[#8a6d2a]',
      )}
    >
      {content}
    </button>
  )

  const colorBtn = (active: boolean, onClick: () => void, name: string, hex: string) =>
    optBtn(active, onClick, (
      <span className="flex items-center gap-1.5">
        <span className="h-3.5 w-3.5 rounded-full border border-black/40" style={{ background: hex }} />
        {name}
      </span>
    ))

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[#8a7d5e]">外觀隨時可換，神器裝備則要完成任務才能獲得！</span>
        <button onClick={() => setLook(classRoom.id, student.id, randomLook())} className="btn-ghost-dark px-2.5 py-1 text-xs">
          <Dices size={13} /> 隨機變裝
        </button>
      </div>

      <OptionRow label="膚色（臉部）">
        {SKINS.map(s => (
          <span key={s.id} className="inline-block">
            {colorBtn(look.skin === s.id, () => update({ skin: s.id }), s.name, s.hex)}
          </span>
        ))}
      </OptionRow>

      <OptionRow label="蚵殼顏色">
        {SHELL_COLORS.map(s => (
          <span key={s.id} className="inline-block">
            {colorBtn(look.shell === s.id, () => update({ shell: s.id }), s.name, s.hex)}
          </span>
        ))}
      </OptionRow>

      <OptionRow label="眼睛">
        {EYES.map(e => (
          <span key={e.id} className="inline-block">
            {optBtn(look.eyes === e.id, () => update({ eyes: e.id }), e.name)}
          </span>
        ))}
      </OptionRow>

      <OptionRow label="嘴巴">
        {MOUTHS.map(m => (
          <span key={m.id} className="inline-block">
            {optBtn(look.mouth === m.id, () => update({ mouth: m.id }), m.name)}
          </span>
        ))}
      </OptionRow>

      <OptionRow label="腮紅">
        {BLUSHES.map(b => (
          <span key={b.id} className="inline-block">
            {optBtn(look.blush === b.id, () => update({ blush: b.id }), b.name)}
          </span>
        ))}
      </OptionRow>
    </div>
  )
}
