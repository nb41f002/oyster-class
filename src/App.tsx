import { useState } from 'react'
import { GuildProvider, useGuild } from '@/store/guild'
import type { GuildState } from '@contracts/guild'
import { CLASS_ICONS, NPCS, classIconImg } from '@contracts/guild'
import Hall from '@/sections/Hall'
import ClassView from '@/sections/ClassView'
import Leaderboard from '@/sections/Leaderboard'
import Quests from '@/sections/Quests'
import AdventureLog from '@/sections/AdventureLog'
import Tools from '@/sections/Tools'
import Kitchen from '@/sections/Kitchen'
import DisplayView from '@/sections/DisplayView'
import LevelUpOverlay from '@/components/LevelUpOverlay'
import FateRollOverlay from '@/components/FateRollOverlay'
import BossDefeatOverlay from '@/components/BossDefeatOverlay'
import RoomGate from '@/components/RoomGate'
import RoomQr from '@/components/RoomQr'
import { cn } from '@/lib/utils'
import {
  Castle, Trophy, Scroll, BookOpen, Dices, Plus, X, Menu,
  Download, Upload, RefreshCcw, Trash2, MonitorPlay, Copy, Check, LogOut, Wifi, WifiOff, Loader2, CookingPot, HardDrive,
} from 'lucide-react'
import { useRef } from 'react'

type View = { kind: 'hall' } | { kind: 'class'; id: string } | { kind: 'leaderboard' } | { kind: 'quests' } | { kind: 'log' } | { kind: 'tools' } | { kind: 'kitchen' }

export default function App() {
  return (
    <GuildProvider>
      <Root />
    </GuildProvider>
  )
}

function Root() {
  const { roomCode, state } = useGuild()
  if (!roomCode) return <RoomGate />
  if (!state) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-[#a89a78]">
        <Loader2 size={28} className="animate-spin text-[#d4a437]" />
        正在進入公會大門…
      </div>
    )
  }
  return <Shell />
}

function Shell() {
  const { state, roomCode, roomName, connected, offline, leaveRoom, isHost, role, setRole } = useGuild()
  const [view, setView] = useState<View>({ kind: 'hall' })
  const [navOpen, setNavOpen] = useState(false)
  const [editingClassId, setEditingClassId] = useState<string | null>(null)
  const [showNewClass, setShowNewClass] = useState(false)
  const [displayMode, setDisplayMode] = useState(false)
  const [copied, setCopied] = useState(false)

  const activeClass = view.kind === 'class' ? state?.classes.find(c => c.id === view.id) : undefined

  const go = (v: View) => {
    setView(v)
    setNavOpen(false)
  }

  const copyCode = () => {
    if (!roomCode) return
    navigator.clipboard?.writeText(roomCode).catch(() => undefined)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const navItem = (label: string, icon: React.ReactNode, active: boolean, onClick: () => void) => (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm font-bold transition-all',
        active ? 'border-[#8a6d2a] bg-[#3a2f1d] text-[#f0cd6b] shadow-[0_0_12px_rgba(212,164,55,0.2)]' : 'border-transparent text-[#a89a78] hover:bg-[#2a2115] hover:text-[#e8dcb8]',
      )}
    >
      {icon} {label}
    </button>
  )

  const sidebar = (
    <div className="flex h-full flex-col gap-1 overflow-y-auto p-4">
      {/* logo */}
      <button onClick={() => go({ kind: 'hall' })} className="mb-3 flex items-center gap-3 px-1">
        <img src="/characters/guild-master.webp" alt="" className="h-12 w-12 object-contain drop-shadow" />
        <div className="min-w-0 text-left">
          <div className="font-display gold-text text-sm font-black tracking-widest">FOODIE GUILD</div>
          <div className="truncate text-base font-black leading-tight text-[#f0e6c8]">{roomName || '美食勇者冒險公會'}</div>
        </div>
      </button>

      {/* room code card */}
      <div className="mb-2 rounded-xl border border-[#8a6d2a] bg-[#2e2110] p-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold tracking-widest text-[#a89a78]">房間碼 ROOM CODE</span>
          {offline ? (
            <span className="flex items-center gap-1 text-[10px] text-[#d4a437]"><HardDrive size={11} /> 本機演示</span>
          ) : connected ? (
            <span className="flex items-center gap-1 text-[10px] text-[#7a9e4e]"><Wifi size={11} /> 已連線</span>
          ) : (
            <span className="flex items-center gap-1 text-[10px] text-[#e08a6a]"><WifiOff size={11} /> 重新連線中</span>
          )}
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="font-display text-2xl font-black tracking-[0.35em] text-[#f0cd6b]">{roomCode}</span>
          <button onClick={copyCode} className="rounded-lg p-1.5 text-[#a89a78] hover:bg-[#3a2f1d] hover:text-[#f0cd6b]" title="複製房間碼">
            {copied ? <Check size={15} className="text-[#7a9e4e]" /> : <Copy size={15} />}
          </button>
        </div>
        <div className="mt-1.5 flex gap-1">
          <button
            type="button"
            onClick={() => setRole('host')}
            className={cn('flex-1 rounded-md border px-1.5 py-1 text-[10px] font-bold', isHost ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#8a7d5e]')}
          >
            教師
          </button>
          <button
            type="button"
            onClick={() => setRole('player')}
            className={cn('flex-1 rounded-md border px-1.5 py-1 text-[10px] font-bold', role === 'player' ? 'border-[#7a9e4e] bg-[#1a2a18] text-[#b8d47a]' : 'border-[#4a3d28] text-[#8a7d5e]')}
          >
            學生
          </button>
        </div>
        <div className="mt-0.5 text-[10px] leading-snug text-[#6b5f45]">手機開啟同一網址輸入此碼；學生請選「學生端」以免看到價格</div>
        {roomCode && (
          <div className="mt-2">
            <RoomQr roomCode={roomCode} role="player" size={120} />
          </div>
        )}
      </div>

      {navItem('公會大廳', <Castle size={16} />, view.kind === 'hall', () => go({ kind: 'hall' }))}

      <div className="mb-1 mt-3 flex items-center justify-between px-1">
        <span className="text-[11px] font-bold tracking-widest text-[#6b5f45]">冒險隊伍</span>
        <button onClick={() => setShowNewClass(true)} className="rounded-md p-1 text-[#8a7d5e] hover:bg-[#3a2f1d] hover:text-[#d4a437]" title="新增隊伍">
          <Plus size={14} />
        </button>
      </div>
      {(state?.classes ?? []).map(c => (
        <button
          key={c.id}
          onClick={() => go({ kind: 'class', id: c.id })}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm font-bold transition-all',
            view.kind === 'class' && view.id === c.id ? 'border-[#8a6d2a] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-transparent text-[#a89a78] hover:bg-[#2a2115] hover:text-[#e8dcb8]',
          )}
        >
          <img src={classIconImg(c.iconJobId)} alt="" className="h-8 w-8 object-contain" />
          <span className="min-w-0 flex-1">
            <span className="block truncate">{c.name}</span>
            <span className="block text-[10px] font-normal opacity-70">
              {c.subtitle} · {(state?.students[c.id] ?? []).length} 人
            </span>
          </span>
        </button>
      ))}

      <div className="mb-1 mt-3 px-1 text-[11px] font-bold tracking-widest text-[#6b5f45]">公會事務</div>
      {navItem('英雄排行榜', <Trophy size={16} />, view.kind === 'leaderboard', () => go({ kind: 'leaderboard' }))}
      {navItem('公會任務板', <Scroll size={16} />, view.kind === 'quests', () => go({ kind: 'quests' }))}
      {navItem('冒險日誌', <BookOpen size={16} />, view.kind === 'log', () => go({ kind: 'log' }))}
      {navItem('中央廚房', <CookingPot size={16} />, view.kind === 'kitchen', () => go({ kind: 'kitchen' }))}
      {navItem('命運祭壇', <Dices size={16} />, view.kind === 'tools', () => go({ kind: 'tools' }))}

      <button onClick={() => setDisplayMode(true)} className="mt-3 flex w-full items-center gap-2.5 rounded-xl border border-[#3a5a6b] bg-[#1a2e3a] px-3.5 py-2.5 text-left text-sm font-bold text-[#8ac8e8] transition-all hover:bg-[#22404f]">
        <MonitorPlay size={16} /> 展示模式（投影）
      </button>

      <DataManager />

      <button onClick={leaveRoom} className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-[#6b5f45] hover:text-[#e08a6a]">
        <LogOut size={12} /> 離開公會（換房間）
      </button>
    </div>
  )

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-[#3a2f1d] bg-[#1c1610]/95 lg:block">{sidebar}</aside>

      {navOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setNavOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 overflow-y-auto border-r border-[#3a2f1d] bg-[#1c1610]">{sidebar}</aside>
        </div>
      )}

      <main className="min-w-0 flex-1 lg:pl-64">
        <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-[#3a2f1d] bg-[#1c1610]/95 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setNavOpen(true)} className="rounded-lg p-1.5 text-[#c9b98a] hover:bg-[#3a2f1d]"><Menu size={20} /></button>
          <img src="/characters/guild-master.webp" alt="" className="h-8 w-8 object-contain" />
          <span className="min-w-0 flex-1 truncate font-black text-[#f0e6c8]">{roomName || '美食勇者冒險公會'}</span>
          <span className="font-display rounded-md border border-[#8a6d2a] bg-[#2e2110] px-2 py-0.5 text-sm font-black tracking-[0.2em] text-[#f0cd6b]">{roomCode}</span>
        </div>

        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          {view.kind === 'hall' && <Hall onOpenClass={id => go({ kind: 'class', id })} onOpenLog={() => go({ kind: 'log' })} />}
          {view.kind === 'class' && activeClass && (
            <ClassView key={activeClass.id} classRoom={activeClass} onRename={() => setEditingClassId(activeClass.id)} />
          )}
          {view.kind === 'class' && !activeClass && <Hall onOpenClass={id => go({ kind: 'class', id })} onOpenLog={() => go({ kind: 'log' })} />}
          {view.kind === 'leaderboard' && <Leaderboard />}
          {view.kind === 'quests' && <Quests />}
          {view.kind === 'log' && <AdventureLog />}
          {view.kind === 'tools' && <Tools />}
          {view.kind === 'kitchen' && <Kitchen />}
        </div>
      </main>

      <LevelUpOverlay />
      <FateRollOverlay />
      <BossDefeatOverlay />
      {displayMode && <DisplayView onClose={() => setDisplayMode(false)} />}
      {showNewClass && <ClassDialog onClose={() => setShowNewClass(false)} />}
      {editingClassId && <ClassDialog classId={editingClassId} onClose={() => setEditingClassId(null)} />}
    </div>
  )
}

function ClassDialog({ classId, onClose }: { classId?: string; onClose: () => void }) {
  const { state, addClass, renameClass, removeClass } = useGuild()
  const existing = classId ? state?.classes.find(c => c.id === classId) : undefined
  const [name, setName] = useState(existing?.name ?? '')
  const [subtitle, setSubtitle] = useState(existing?.subtitle ?? '')
  const [iconJobId, setIconJobId] = useState(existing?.iconJobId ?? CLASS_ICONS[0].id)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const submit = () => {
    if (!name.trim()) return
    if (existing && classId) renameClass(classId, name.trim(), subtitle.trim())
    else addClass(name.trim(), subtitle.trim(), iconJobId)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="guild-panel rpg-frame relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#4a3d28] px-5 py-4">
          <span className="text-lg font-black text-[#f0e6c8]">{existing ? '編輯隊伍' : '成立新隊伍'}</span>
          <button onClick={onClose} className="rounded-lg p-1.5 text-[#a89a78] hover:bg-[#3a2f1d]"><X size={18} /></button>
        </div>
        <div className="space-y-4 p-5">
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="隊伍名稱，例如：竹筍勇者團"
            className="w-full rounded-lg border border-[#4a3d28] bg-[#1a150e] px-3 py-2 text-sm text-[#f0e6c8] placeholder:text-[#6b5f45] focus:border-[#d4a437] focus:outline-none"
          />
          <input
            value={subtitle}
            onChange={e => setSubtitle(e.target.value)}
            placeholder="副標（可留空），例如：高年級"
            className="w-full rounded-lg border border-[#4a3d28] bg-[#1a150e] px-3 py-2 text-sm text-[#f0e6c8] placeholder:text-[#6b5f45] focus:border-[#d4a437] focus:outline-none"
          />
          {!existing && (
            <div>
              <div className="mb-1.5 text-sm font-bold text-[#c9b98a]">隊伍圖示</div>
              <div className="grid grid-cols-6 gap-2">
                {CLASS_ICONS.map(n => (
                  <button
                    key={n.id}
                    onClick={() => setIconJobId(n.id)}
                    className={cn('flex items-center justify-center rounded-xl border p-1.5 transition-all', iconJobId === n.id ? 'border-[#d4a437] bg-[#3a2f1d]' : 'border-[#4a3d28] bg-[#1f1912] hover:border-[#8a6d2a]')}
                    title={n.name}
                  >
                    <img src={n.img} alt={n.name} className="h-9 w-9 object-contain" />
                  </button>
                ))}
                {NPCS.map(n => (
                  <button
                    key={n.id}
                    onClick={() => setIconJobId(n.id)}
                    className={cn('flex items-center justify-center rounded-xl border p-1.5 transition-all', iconJobId === n.id ? 'border-[#d4a437] bg-[#3a2f1d]' : 'border-[#4a3d28] bg-[#1f1912] hover:border-[#8a6d2a]')}
                    title={n.name}
                  >
                    <img src={n.img} alt={n.name} className="h-9 w-9 object-contain" />
                  </button>
                ))}
              </div>
            </div>
          )}
          <button onClick={submit} disabled={!name.trim()} className="btn-gold w-full py-2.5">
            {existing ? '儲存變更' : '⚔️ 成立隊伍'}
          </button>
          {existing && (
            confirmDelete ? (
              <div className="flex items-center justify-center gap-2">
                <span className="text-xs text-[#e08a6a]">確定解散「{existing.name}」？學員資料將一併移除。</span>
                <button onClick={() => { removeClass(existing.id); onClose() }} className="rounded-lg border border-[#6b3a2a] bg-[#3d2419] px-3 py-1.5 text-xs font-bold text-[#e8a98a]">確定解散</button>
              </div>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="mx-auto flex items-center gap-1 text-xs text-[#8a6a5a] hover:text-[#e08a6a]">
                <Trash2 size={13} /> 解散此隊伍
              </button>
            )
          )}
        </div>
      </div>
    </div>
  )
}

function DataManager() {
  const { state, resetAll, importState } = useGuild()
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const doExport = () => {
    if (!state) return
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `美食勇者公會存檔_${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const doImport = (f: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as GuildState
        if (parsed.classes && parsed.students) {
          importState(parsed)
          alert('存檔匯入成功！')
        } else alert('檔案格式不正確')
      } catch {
        alert('檔案格式不正確')
      }
    }
    reader.readAsText(f)
  }

  return (
    <div className="mt-auto space-y-1.5 border-t border-[#3a2f1d] pt-3">
      <div className="flex gap-1.5">
        <button onClick={doExport} className="btn-ghost-dark flex-1 px-2 py-1.5 text-xs"><Download size={13} /> 匯出存檔</button>
        <button onClick={() => fileRef.current?.click()} className="btn-ghost-dark flex-1 px-2 py-1.5 text-xs"><Upload size={13} /> 匯入存檔</button>
        <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={e => e.target.files?.[0] && doImport(e.target.files[0])} />
      </div>
      {confirmReset ? (
        <button onClick={() => { resetAll(); setConfirmReset(false) }} className="w-full rounded-lg border border-[#6b3a2a] bg-[#3d2419] px-2 py-1.5 text-xs font-bold text-[#e8a98a]">
          再按一次確認重置全部資料！
        </button>
      ) : (
        <button onClick={() => setConfirmReset(true)} className="btn-ghost-dark w-full px-2 py-1.5 text-xs text-[#8a6a5a]">
          <RefreshCcw size={13} /> 重置公會資料
        </button>
      )}
    </div>
  )
}
