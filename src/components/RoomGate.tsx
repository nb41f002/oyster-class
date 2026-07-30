import { useEffect, useState } from 'react'
import { useGuild, type ClientRole } from '@/store/guild'
import { Castle, KeyRound, Loader2, PlusCircle, Smartphone, GraduationCap, Tablet } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function RoomGate() {
  const { createRoom, joinRoom, startOfflineDemo } = useGuild()
  const [mode, setMode] = useState<'pick' | 'create' | 'join'>('pick')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [joinRole, setJoinRole] = useState<ClientRole>('player')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [autoTried, setAutoTried] = useState(false)

  const doCreate = async () => {
    if (!name.trim()) return
    setBusy(true); setError('')
    try { await createRoom(name.trim()) } catch { setError('建立失敗，請檢查網路 / 資料庫後再試（或改用本機演示）') }
    setBusy(false)
  }

  const doJoin = async (overrideCode?: string, overrideRole?: ClientRole) => {
    const c = (overrideCode ?? code).trim()
    const r = overrideRole ?? joinRole
    if (c.length < 4) return
    setBusy(true); setError('')
    try { await joinRoom(c, r) } catch (e) { setError(e instanceof Error ? e.message : '加入失敗') }
    setBusy(false)
  }

  // QR / 連結：?code=XXXX&role=player
  useEffect(() => {
    if (autoTried) return
    setAutoTried(true)
    try {
      const params = new URLSearchParams(window.location.search)
      const c = (params.get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
      const r = params.get('role') === 'host' ? 'host' : 'player'
      if (c.length >= 4) {
        setMode('join')
        setCode(c)
        setJoinRole(r)
        void doJoin(c, r)
      }
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoTried])

  const doOffline = (asRole: ClientRole = 'host') => {
    setBusy(true); setError('')
    try { startOfflineDemo('本機演示公會', asRole) } catch { setError('啟動本機演示失敗') }
    setBusy(false)
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="guild-panel rpg-frame w-full max-w-md overflow-hidden rounded-2xl">
        <div className="flex flex-col items-center gap-2 border-b border-[#4a3d28] bg-gradient-to-b from-[#2e2517] to-transparent px-6 pb-5 pt-8 text-center">
          <img src="/characters/guild-master.webp" alt="公會長" className="h-24 w-24 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.7)]" />
          <div className="font-display gold-text text-xl font-black tracking-widest">FOODIE GUILD</div>
          <h1 className="text-2xl font-black text-[#f0e6c8]">美食勇者冒險公會</h1>
          <p className="text-sm text-[#a89a78]">台南小蚵人說書辦桌 · 雙語營隊班級管理系統</p>
        </div>

        <div className="space-y-3 p-6">
          {mode === 'pick' && (
            <>
              <button onClick={() => doOffline('host')} disabled={busy} className="btn-gold w-full py-3 text-base">
                {busy ? <Loader2 size={18} className="animate-spin" /> : <GraduationCap size={18} />} 教師端 · 本機演示
              </button>
              <button onClick={() => doOffline('player')} disabled={busy} className="btn-ghost-dark w-full py-3 text-base">
                <Tablet size={18} /> 學生端 · 本機演示（平板）
              </button>
              <button onClick={() => setMode('create')} className="btn-ghost-dark w-full py-3 text-base">
                <PlusCircle size={18} /> 建立線上公會（需 MySQL）
              </button>
              <button onClick={() => setMode('join')} className="btn-ghost-dark w-full py-3 text-base">
                <KeyRound size={18} /> 用房間碼加入
              </button>
              <div className="rounded-xl border border-[#3a2f1d] bg-[#1a150e] p-3 text-xs leading-relaxed text-[#8a7d5e]">
                <Smartphone size={13} className="mr-1 inline" />
                <b className="text-[#f0cd6b]">教師端</b>可抽卡、設價、確認上菜；<b className="text-[#f0cd6b]">學生端</b>看不到真實價格，用平板猜價／辦桌。<br />
                線上模式：老師建立公會取得 <b className="text-[#f0cd6b]">6 位房間碼</b>，學生輸入同一碼即可。
              </div>
            </>
          )}

          {mode === 'create' && (
            <>
              <label className="block text-sm font-bold text-[#c9b98a]">公會名稱</label>
              <input
                autoFocus
                value={name}
                onChange={e => setName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && doCreate()}
                placeholder="例如：保西營隊公會、龍崗五年級公會"
                className="w-full rounded-lg border border-[#4a3d28] bg-[#1a150e] px-3 py-2.5 text-sm text-[#f0e6c8] placeholder:text-[#6b5f45] focus:border-[#d4a437] focus:outline-none"
              />
              {error && <div className="text-sm text-[#e08a6a]">{error}</div>}
              <div className="flex gap-2">
                <button onClick={() => { setMode('pick'); setError('') }} className="btn-ghost-dark flex-1">返回</button>
                <button onClick={doCreate} disabled={busy || !name.trim()} className={cn('btn-gold flex-1', busy && 'opacity-60')}>
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <Castle size={16} />} 建立
                </button>
              </div>
            </>
          )}

          {mode === 'join' && (
            <>
              <label className="block text-sm font-bold text-[#c9b98a]">輸入 6 位房間碼</label>
              <input
                autoFocus
                value={code}
                onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                onKeyDown={e => e.key === 'Enter' && doJoin()}
                placeholder="例如：K7M2PQ"
                className="font-display w-full rounded-lg border border-[#4a3d28] bg-[#1a150e] px-3 py-3 text-center text-2xl font-black tracking-[0.4em] text-[#f0cd6b] placeholder:text-[#4a3d28] focus:border-[#d4a437] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setJoinRole('player')}
                  className={cn('rounded-xl border px-3 py-2 text-sm font-bold', joinRole === 'player' ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#a89a78]')}
                >
                  <Tablet size={14} className="mr-1 inline" /> 學生端
                </button>
                <button
                  type="button"
                  onClick={() => setJoinRole('host')}
                  className={cn('rounded-xl border px-3 py-2 text-sm font-bold', joinRole === 'host' ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#a89a78]')}
                >
                  <GraduationCap size={14} className="mr-1 inline" /> 教師端
                </button>
              </div>
              {error && <div className="text-sm text-[#e08a6a]">{error}</div>}
              <div className="flex gap-2">
                <button onClick={() => { setMode('pick'); setError('') }} className="btn-ghost-dark flex-1">返回</button>
                <button onClick={() => void doJoin()} disabled={busy || code.length < 4} className={cn('btn-gold flex-1', busy && 'opacity-60')}>
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />} 加入公會
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
