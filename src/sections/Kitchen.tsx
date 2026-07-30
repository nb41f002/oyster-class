import { useEffect, useMemo, useState } from 'react'
import { useGuild, sfx } from '@/store/guild'
import { DISHES, INGREDIENTS, banquetKey, dishSentenceCards, ingredientById } from '@contracts/guild'
import FoodIcon from '@/components/FoodIcon'
import { cn } from '@/lib/utils'
import { CookingPot, Store, RotateCcw, Star, Eye, EyeOff, Tablet, GraduationCap } from 'lucide-react'

const PRICE_KEY = 'guild-kitchen-prices'

function loadPriceOverrides(): Record<string, number> {
  try {
    const raw = localStorage.getItem(PRICE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, number>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function priceOf(id: string, overrides: Record<string, number>) {
  if (typeof overrides[id] === 'number') return overrides[id]
  return ingredientById(id)?.price ?? 0
}

/** 線上炒菜（市集猜價）＋線上辦桌（四道菜挑戰）— 教師／學生分流 */
export default function Kitchen() {
  const { isHost } = useGuild()
  const [tab, setTab] = useState<'market' | 'banquet'>('market')
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-black text-[#f0e6c8]">
          <CookingPot size={22} className="text-[#d4a437]" /> 中央廚房
          <span className={cn('rounded-full border px-2.5 py-0.5 text-xs font-bold', isHost ? 'border-[#8a6d2a] bg-[#2e2110] text-[#f0cd6b]' : 'border-[#4a6a3a] bg-[#1a2a18] text-[#b8d47a]')}>
            {isHost ? <><GraduationCap size={12} className="mr-1 inline" />教師端</> : <><Tablet size={12} className="mr-1 inline" />學生端</>}
          </span>
        </h1>
        <div className="flex gap-2">
          <button onClick={() => setTab('market')} className={cn('rounded-xl border px-4 py-2 text-sm font-bold transition-all', tab === 'market' ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#a89a78] hover:text-[#d8cba8]')}>
            <Store size={14} className="mr-1 inline" /> 線上炒菜・市集猜價
          </button>
          <button onClick={() => setTab('banquet')} className={cn('rounded-xl border px-4 py-2 text-sm font-bold transition-all', tab === 'banquet' ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#a89a78] hover:text-[#d8cba8]')}>
            <CookingPot size={14} className="mr-1 inline" /> 線上辦桌・四道菜挑戰
          </button>
        </div>
      </div>
      {tab === 'market' ? <MarketGuess /> : <BanquetCook />}
    </div>
  )
}

/* ---------------- 線上炒菜：市集猜價 ---------------- */

const GUESS_OPTIONS = [20, 30, 40, 50, 60, 80, 100]
const SELF_KEY = 'guild-kitchen-self'

function MarketGuess() {
  const { state, isHost, marketDraw, marketGuess, marketReveal, marketClear } = useGuild()
  const classes = state?.classes ?? []
  const market = state?.kitchen?.market
  const current = market?.ingredientId ?? null
  const revealed = !!market?.revealed
  const guesses = market?.guesses ?? []
  const answerPrice = market?.answerPrice

  const [priceMap, setPriceMap] = useState<Record<string, number>>(() => loadPriceOverrides())
  const [deck, setDeck] = useState<string[]>([])
  const [guess, setGuess] = useState<number | null>(null)
  const [showPriceBoard, setShowPriceBoard] = useState(false)
  const [selfClassId, setSelfClassId] = useState('')
  const [selfStudentId, setSelfStudentId] = useState('')
  const [submitted, setSubmitted] = useState(false)

  // 學生身分：記住選過的人
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SELF_KEY)
      if (!raw) return
      const p = JSON.parse(raw) as { classId?: string; studentId?: string }
      if (p.classId) setSelfClassId(p.classId)
      if (p.studentId) setSelfStudentId(p.studentId)
    } catch { /* ignore */ }
  }, [])
  useEffect(() => {
    localStorage.setItem(PRICE_KEY, JSON.stringify(priceMap))
  }, [priceMap])
  useEffect(() => {
    if (selfClassId && selfStudentId) {
      localStorage.setItem(SELF_KEY, JSON.stringify({ classId: selfClassId, studentId: selfStudentId }))
    }
  }, [selfClassId, selfStudentId])
  useEffect(() => {
    // 新題清空本機 submitted 狀態
    setSubmitted(false)
    setGuess(null)
  }, [current, market?.updatedAt])

  const effectiveClassId = selfClassId || classes[0]?.id || ''
  const students = state?.students[effectiveClassId] ?? []
  const me = students.find(s => s.id === selfStudentId)
  const ing = current ? ingredientById(current) : null
  const realPrice = current ? (answerPrice ?? priceOf(current, priceMap)) : 0

  // 每位學生最新一票（顯示用）
  const latestGuesses = useMemo(() => {
    const map = new Map<string, (typeof guesses)[0]>()
    for (const g of guesses) map.set(g.studentId, g)
    return [...map.values()].sort((a, b) => a.ts - b.ts)
  }, [guesses])

  const ranked = useMemo(() => {
    if (!revealed || answerPrice == null) return []
    return latestGuesses
      .map(g => ({ ...g, diff: Math.abs(g.price - answerPrice), exact: g.price === answerPrice }))
      .sort((a, b) => a.diff - b.diff || a.ts - b.ts)
  }, [latestGuesses, revealed, answerPrice])

  const draw = () => {
    if (!isHost) return
    sfx.dice()
    let d = deck
    if (!d.length) d = [...INGREDIENTS.map(i => i.id)].sort(() => Math.random() - 0.5)
    const [next, ...rest] = d
    setDeck(rest)
    if (next) marketDraw(next)
  }

  const submitGuess = () => {
    if (isHost || guess == null || !me || !effectiveClassId || !current || revealed) return
    marketGuess(me.id, me.name, effectiveClassId, guess)
    setSubmitted(true)
    sfx.dice()
  }

  const doReveal = () => {
    if (!isHost || !current || revealed) return
    const ans = priceOf(current, priceMap)
    sfx.levelup()
    marketReveal(ans)
  }

  const setPrice = (id: string, price: number) => {
    if (!isHost) return
    setPriceMap(prev => ({ ...prev, [id]: price }))
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="guild-panel rpg-frame flex flex-col items-center p-6">
        <div className="mb-1 text-xs font-bold tracking-wider text-[#8a7d5e]">The Price is Right 食材標價猜猜樂</div>
        <div className="mb-4 text-center text-sm text-[#a89a78]">
          {isHost
            ? '教師：抽卡 → 看學生猜測清單 → 揭曉後系統依接近度自動加分'
            : '學生：選自己 → 選價格送出 → 等老師揭曉（看不到答案）'}
        </div>

        {/* 學生選自己 */}
        {!isHost && (
          <div className="mb-4 w-full max-w-md space-y-2 rounded-xl border border-[#4a3d28] bg-[#1a150e] p-3">
            <div className="text-xs font-bold text-[#c9b98a]">我是誰？（送出猜測用）</div>
            <div className="flex flex-wrap gap-1.5">
              {classes.map(c => (
                <button key={c.id} type="button" onClick={() => { setSelfClassId(c.id); setSelfStudentId('') }}
                  className={cn('rounded-lg border px-2 py-1 text-xs font-bold', effectiveClassId === c.id ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#a89a78]')}>
                  {c.name}
                </button>
              ))}
            </div>
            <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
              {students.map(s => (
                <button key={s.id} type="button" onClick={() => setSelfStudentId(s.id)}
                  className={cn('rounded-lg border px-2 py-1 text-xs font-bold', selfStudentId === s.id ? 'border-[#7a9e4e] bg-[#1a2a18] text-[#b8d47a]' : 'border-[#4a3d28] text-[#a89a78]')}>
                  {s.name}
                </button>
              ))}
            </div>
            {!me && <div className="text-[11px] text-[#e08a6a]">請先選隊伍與名字，才能送出猜測</div>}
          </div>
        )}

        {!ing ? (
          isHost ? (
            <button onClick={draw} className="btn-gold px-10 py-4 text-xl">🃏 抽一張食材卡</button>
          ) : (
            <div className="rounded-xl border border-dashed border-[#4a3d28] px-6 py-8 text-center text-sm text-[#8a7d5e]">
              等待老師抽卡出題…
            </div>
          )
        ) : (
          <>
            <div className={cn('flex w-full max-w-sm flex-col items-center rounded-3xl border-2 p-8 transition-all', revealed ? 'animate-glow border-[#d4a437] bg-[#2a2115]' : 'border-[#8a6d2a] bg-[#241d14]')}>
              <FoodIcon src={ing.img} emoji={ing.emoji} alt={ing.zh} sizeClass="h-28 w-28" />
              <div className="font-display mt-4 text-3xl font-black text-[#f0e6c8]">{ing.en}</div>
              <div className="text-lg text-[#c9b98a]">{ing.zh}</div>
              <div className="font-display mt-4 text-xl font-black text-[#f0cd6b]">How much is the {ing.en.toLowerCase()}?</div>
              {revealed ? (
                <div className="font-display mt-3 rounded-2xl border border-[#d4a437] bg-[#3a2f1d] px-8 py-3 text-4xl font-black text-[#f0cd6b]">
                  {realPrice} 元
                </div>
              ) : (
                <div className="mt-3 rounded-2xl border border-dashed border-[#6b5f45] px-8 py-3 text-2xl text-[#6b5f45]">？元</div>
              )}
            </div>

            {!revealed ? (
              <div className="mt-5 w-full max-w-md">
                {isHost ? (
                  <>
                    <div className="mb-2 text-center text-sm font-bold text-[#c9b98a]">
                      已收到 {latestGuesses.length} 位學生猜測
                    </div>
                    <button onClick={doReveal} disabled={!latestGuesses.length} className="btn-gold w-full py-3 text-lg disabled:opacity-40">
                      💰 揭曉價格並結算 EXP
                    </button>
                    <button onClick={() => marketClear()} className="btn-ghost-dark mt-2 w-full py-2 text-sm">取消本題</button>
                  </>
                ) : (
                  <>
                    <div className="mb-2 text-center text-sm font-bold text-[#c9b98a]">我猜（I guess ___ dollars）</div>
                    <div className="flex flex-wrap justify-center gap-2">
                      {GUESS_OPTIONS.map(p => (
                        <button key={p} onClick={() => setGuess(p)} disabled={!me}
                          className={cn('font-display rounded-xl border px-4 py-2 text-lg font-black transition-all active:scale-95 disabled:opacity-40', guess === p ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] bg-[#1f1912] text-[#a89a78] hover:border-[#8a6d2a]')}>
                          {p}
                        </button>
                      ))}
                    </div>
                    <button onClick={submitGuess} disabled={!me || guess == null} className="btn-gold mt-4 w-full py-3 text-lg disabled:opacity-40">
                      {submitted ? '✓ 已送出，可改選後再送' : '送出猜測'}
                    </button>
                    <div className="mt-2 text-center text-xs text-[#8a7d5e]">
                      {submitted ? `你猜 ${guess ?? '—'} 元 · 等老師揭曉` : '送出後老師端會即時看到'}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="mt-5 w-full max-w-md space-y-2">
                <div className="text-center text-sm font-bold text-[#b8d47a]">已揭曉！接近度排名（EXP 已自動發放）</div>
                <div className="max-h-48 space-y-1 overflow-y-auto">
                  {ranked.map((g, i) => (
                    <div key={g.studentId} className={cn('flex items-center justify-between rounded-lg px-3 py-1.5 text-sm', i === 0 ? 'bg-[#2a3018] text-[#b8d47a]' : 'bg-[#171209] text-[#d8cba8]')}>
                      <span className="font-bold">#{i + 1} {g.studentName}</span>
                      <span className="font-display">{g.price} 元{g.exact ? ' 🎯' : `（差 ${g.diff}）`}</span>
                    </div>
                  ))}
                  {!ranked.length && <div className="text-center text-xs text-[#6b5f45]">本回合沒有人送出猜測</div>}
                </div>
                {isHost && (
                  <button onClick={draw} className="btn-gold mt-2 w-full py-3">下一題</button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className="space-y-4">
        {/* 老師：即時猜測清單 */}
        {isHost && (
          <div className="guild-panel p-4">
            <div className="mb-2 text-sm font-bold text-[#c9b98a]">學生猜測清單（即時）</div>
            {!current && <div className="text-xs text-[#6b5f45]">抽卡後會顯示各人猜測</div>}
            {current && !latestGuesses.length && <div className="text-xs text-[#6b5f45]">等待學生送出…</div>}
            <div className="max-h-56 space-y-1 overflow-y-auto">
              {latestGuesses.map(g => (
                <div key={g.studentId} className="flex items-center justify-between rounded-md bg-[#171209] px-2 py-1.5 text-xs">
                  <span className="text-[#d8cba8]">{g.studentName}</span>
                  <span className="font-display font-black text-[#f0cd6b]">{g.price} 元</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="guild-panel p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#c9b98a]"><Star size={14} className="text-[#d4a437]" /> 句型法寶</div>
          <div className="space-y-2 text-sm">
            <div className="rounded-lg bg-[#171209] p-2.5"><span className="text-[#6ab0e0]">T:</span> <span className="font-bold text-[#f0e6c8]">How much is the ___?</span></div>
            <div className="rounded-lg bg-[#171209] p-2.5"><span className="text-[#b8d47a]">S:</span> <span className="font-bold text-[#f0e6c8]">I guess ___ dollars.</span></div>
            <div className="rounded-lg bg-[#171209] p-2.5"><span className="text-[#6ab0e0]">T:</span> <span className="font-bold text-[#f0e6c8]">It is ___ dollars!</span></div>
          </div>
        </div>

        {isHost ? (
          <div className="guild-panel p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-sm font-bold text-[#c9b98a]">食材價目（僅教師·投影時建議隱藏）</div>
              <button onClick={() => setShowPriceBoard(v => !v)} className="text-[#8a7d5e] hover:text-[#f0cd6b]" title="顯示/隱藏">
                {showPriceBoard ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            </div>
            {showPriceBoard ? (
              <div className="grid grid-cols-1 gap-1.5 text-xs">
                {INGREDIENTS.map(i => (
                  <div key={i.id} className="flex items-center gap-2 rounded-md bg-[#171209] px-2 py-1.5">
                    <FoodIcon src={i.img} emoji={i.emoji} alt={i.zh} sizeClass="h-8 w-8" />
                    <span className="min-w-0 flex-1 text-[#d8cba8]">{i.zh}</span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={priceOf(i.id, priceMap)}
                      onChange={e => setPrice(i.id, Math.max(1, Math.min(999, Number(e.target.value) || 0)))}
                      className="font-display w-16 rounded border border-[#4a3d28] bg-[#1a150e] px-1.5 py-1 text-right font-bold text-[#f0cd6b] focus:border-[#d4a437] focus:outline-none"
                    />
                    <span className="text-[#6b5f45]">元</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-[#6b5f45]">價目已隱藏</div>
            )}
            <div className="mt-2 text-[11px] text-[#6b5f45]">
              EXP：最接近 20／次近 15／第三 10／其餘 5；完全命中再 +5
            </div>
          </div>
        ) : (
          <div className="guild-panel p-4 text-sm leading-relaxed text-[#8a7d5e]">
            <EyeOff size={14} className="mr-1 inline text-[#d4a437]" />
            學生看不到真實價格。送出後可改選再送；揭曉後依「最接近答案」加較多分。
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------------- 線上辦桌：四道菜挑戰（房間同步） ---------------- */

const BANQUET_SELF_KEY = 'guild-banquet-self'

function BanquetCook() {
  const { state, award, isHost, banquetUpsert, banquetConfirm, banquetReject, banquetResetAll } = useGuild()
  const classes = state?.classes ?? []
  const banquetTeams = state?.kitchen?.banquet?.teams ?? {}

  const [classId, setClassId] = useState('')
  const [selfStudentId, setSelfStudentId] = useState('')
  const [dishId, setDishId] = useState<string | null>(null)
  const [pot, setPot] = useState<string[]>([])
  const [cooked, setCooked] = useState<string[]>([])
  const [pending, setPending] = useState<string | null>(null)
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null)

  const effectiveClassId = classId || classes[0]?.id || ''
  const students = state?.students[effectiveClassId] ?? []
  const teamName = classes.find(c => c.id === effectiveClassId)?.name ?? ''
  const me = students.find(s => s.id === selfStudentId)
  const myKey = banquetKey(effectiveClassId, isHost ? undefined : selfStudentId || undefined)

  // 還原學生身分
  useEffect(() => {
    try {
      const raw = localStorage.getItem(BANQUET_SELF_KEY)
      if (!raw) return
      const p = JSON.parse(raw) as { classId?: string; studentId?: string }
      if (p.classId) setClassId(p.classId)
      if (p.studentId) setSelfStudentId(p.studentId)
    } catch { /* ignore */ }
  }, [])
  useEffect(() => {
    if (classId) localStorage.setItem(BANQUET_SELF_KEY, JSON.stringify({ classId, studentId: selfStudentId }))
  }, [classId, selfStudentId])

  // 從房間狀態拉回自己的進度（他端更新時）
  useEffect(() => {
    const t = banquetTeams[myKey]
    if (!t) return
    setDishId(t.dishId)
    setPot(t.pot)
    setCooked(t.cooked)
    setPending(t.pending)
  }, [myKey, state?.kitchen?.banquet?.updatedAt])

  const sync = (patch: Partial<{ dishId: string | null; pot: string[]; cooked: string[]; pending: string | null }>) => {
    if (!effectiveClassId) return
    const next = {
      classId: effectiveClassId,
      className: teamName,
      studentId: isHost ? undefined : (me?.id || selfStudentId || undefined),
      studentName: isHost ? undefined : (me?.name || undefined),
      dishId: patch.dishId !== undefined ? patch.dishId : dishId,
      pot: patch.pot !== undefined ? patch.pot : pot,
      cooked: patch.cooked !== undefined ? patch.cooked : cooked,
      pending: patch.pending !== undefined ? patch.pending : pending,
    }
    banquetUpsert(next)
  }

  const dish = dishId ? DISHES.find(d => d.id === dishId)! : null
  const cookedDishes = cooked.map(id => DISHES.find(d => d.id === id)!).filter(Boolean)
  const allDone = cooked.length === DISHES.length
  const sentences = useMemo(() => dishSentenceCards(teamName, cookedDishes), [teamName, cookedDishes])

  // 教師總覽：所有待確認
  const pendingList = useMemo(() => {
    return Object.entries(banquetTeams)
      .filter(([, t]) => t.pending)
      .map(([key, t]) => ({ key, ...t, dishName: DISHES.find(d => d.id === t.pending!)?.name ?? t.pending! }))
  }, [banquetTeams])

  const pickDish = (id: string) => {
    if (cooked.includes(id) || pending === id) return
    if (!isHost && !me) return
    setDishId(id)
    setPot([])
    setFlash(null)
    sync({ dishId: id, pot: [], pending })
  }

  const addIngredient = (ingId: string) => {
    if (!dish || pot.includes(ingId)) return
    if (!isHost && !me) return
    if (!dish.needs.includes(ingId)) {
      setFlash('no')
      sfx.dice()
      setTimeout(() => setFlash(null), 900)
      return
    }
    const next = [...pot, ingId]
    setPot(next)
    sync({ pot: next, dishId })
    if (next.length === dish.needs.length) {
      sfx.levelup()
      setFlash('ok')
      setTimeout(() => {
        if (isHost) {
          const nextCooked = cooked.includes(dish.id) ? cooked : [...cooked, dish.id]
          setCooked(nextCooked)
          setDishId(null)
          setPot([])
          setFlash(null)
          sync({ cooked: nextCooked, dishId: null, pot: [], pending: null })
        } else {
          setPending(dish.id)
          setDishId(null)
          setPot([])
          setFlash(null)
          sync({ pending: dish.id, dishId: null, pot: [], cooked })
        }
      }, 900)
    }
  }

  const confirmDish = (key: string, id: string) => {
    if (!isHost) return
    banquetConfirm(key, id)
    sfx.quest()
  }

  const rejectPending = (key: string) => {
    if (!isHost) return
    banquetReject(key)
    sfx.dice()
  }

  const finish = () => {
    if (!students.length || !isHost) return
    // 以全房間已完成四菜的隊伍加分
    const doneTeams = Object.values(banquetTeams).filter(t => t.cooked.length >= DISHES.length)
    if (doneTeams.length) {
      for (const t of doneTeams) {
        const ids = (state?.students[t.classId] ?? []).map(s => s.id)
        if (ids.length) award(t.classId, ids, 30, '線上辦桌：四道菜全部上桌！')
      }
    } else if (allDone) {
      award(effectiveClassId, students.map(s => s.id), 30, '線上辦桌：四道菜全部上桌！')
    }
  }

  const reset = () => {
    if (isHost) {
      banquetResetAll()
    }
    setDishId(null)
    setPot([])
    setCooked([])
    setPending(null)
    setFlash(null)
    if (!isHost && me) {
      sync({ dishId: null, pot: [], cooked: [], pending: null })
    }
  }

  // 教師看：各隊總覽卡片
  const teamCards = useMemo(() => Object.entries(banquetTeams), [banquetTeams])

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="guild-panel rpg-frame p-6">
        <div className="mb-1 text-xs font-bold tracking-wider text-[#8a7d5e]">Master Chef Challenge 小廚神大挑戰</div>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="text-sm text-[#a89a78]">
            {isHost
              ? `房間同步進度 · 待確認 ${pendingList.length} 筆 · 本機進度 ${cooked.length}/4`
              : `選菜 → 下鍋 → 送老師確認（${cooked.length}/4）`}
          </div>
          <button onClick={reset} className="btn-ghost-dark px-2.5 py-1 text-xs"><RotateCcw size={12} /> {isHost ? '重置全部進度' : '重置我的進度'}</button>
        </div>

        {/* 學生選身分 */}
        {!isHost && (
          <div className="mb-4 space-y-2 rounded-xl border border-[#4a3d28] bg-[#1a150e] p-3">
            <div className="text-xs font-bold text-[#c9b98a]">我是誰？（進度會同步給老師）</div>
            <div className="flex flex-wrap gap-1.5">
              {classes.map(c => (
                <button key={c.id} type="button" onClick={() => { setClassId(c.id); setSelfStudentId('') }}
                  className={cn('rounded-lg border px-2 py-1 text-xs font-bold', effectiveClassId === c.id ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#a89a78]')}>
                  {c.name}
                </button>
              ))}
            </div>
            <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
              {students.map(s => (
                <button key={s.id} type="button" onClick={() => setSelfStudentId(s.id)}
                  className={cn('rounded-lg border px-2 py-1 text-xs font-bold', selfStudentId === s.id ? 'border-[#7a9e4e] bg-[#1a2a18] text-[#b8d47a]' : 'border-[#4a3d28] text-[#a89a78]')}>
                  {s.name}
                </button>
              ))}
            </div>
            {!me && <div className="text-[11px] text-[#e08a6a]">請選隊伍與名字後再下廚</div>}
          </div>
        )}

        {/* 教師：待確認佇列 */}
        {isHost && pendingList.length > 0 && (
          <div className="mb-4 space-y-2 rounded-2xl border border-[#6ab0e0] bg-[#1a2430] p-4">
            <div className="text-sm font-bold text-[#6ab0e0]">待確認上桌（{pendingList.length}）</div>
            {pendingList.map(p => (
              <div key={p.key} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0f1820] px-3 py-2 text-sm">
                <span className="text-[#d8cba8]">
                  <b className="text-[#f0e6c8]">{p.className}</b>
                  {p.studentName ? ` · ${p.studentName}` : ''}
                  <span className="ml-2 text-[#6ab0e0]">{p.dishName}</span>
                </span>
                <span className="flex gap-1">
                  <button type="button" onClick={() => confirmDish(p.key, p.pending!)} className="rounded-lg border border-[#5d8a3c] bg-[#22301a] px-2 py-1 text-xs font-bold text-[#b8d47a]">確認</button>
                  <button type="button" onClick={() => rejectPending(p.key)} className="rounded-lg border border-[#6b3a2a] bg-[#3d2419] px-2 py-1 text-xs font-bold text-[#e8a98a]">退回</button>
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 菜單 */}
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DISHES.map(d => {
            const done = cooked.includes(d.id)
            const active = dishId === d.id
            const waiting = pending === d.id
            return (
              <button key={d.id} onClick={() => pickDish(d.id)} disabled={done || waiting || (!isHost && !me)}
                className={cn('flex flex-col items-center gap-1 rounded-2xl border-2 p-3 transition-all active:scale-95 disabled:opacity-50',
                  done ? 'border-[#5d8a3c] bg-[#22301a] opacity-80'
                    : waiting ? 'border-[#6ab0e0] bg-[#1a2430]'
                      : active ? 'animate-glow border-[#d4a437] bg-[#3a2f1d]'
                        : 'border-[#4a3d28] bg-[#1f1912] hover:border-[#8a6d2a]')}>
                <FoodIcon src={d.img} emoji={d.emoji} alt={d.name} sizeClass="h-14 w-14" />
                <span className="text-sm font-black text-[#f0e6c8]">{d.name}</span>
                <span className="text-[10px] text-[#8a7d5e]">{d.nameEn}</span>
                <span className={cn('text-[11px] font-bold', done ? 'text-[#b8d47a]' : waiting ? 'text-[#6ab0e0]' : 'text-[#6b5f45]')}>
                  {done ? '✓ 上桌了！' : waiting ? '⏳ 待老師確認' : '待料理'}
                </span>
              </button>
            )
          })}
        </div>

        {/* 鍋子區 */}
        {dish ? (
          <div className={cn('rounded-2xl border-2 p-5 transition-colors', flash === 'no' ? 'border-[#a8553a] bg-[#2e1d14]' : flash === 'ok' ? 'animate-glow border-[#5d8a3c] bg-[#22301a]' : 'border-[#4a3d28] bg-[#171209]')}>
            <div className="mb-3 text-center">
              <div className="mb-2 flex justify-center">
                <FoodIcon src={dish.img} emoji={dish.emoji} alt={dish.name} sizeClass="h-16 w-16" />
              </div>
              <span className="text-lg font-black text-[#f0e6c8]">準備料理：{dish.name}</span>
              <span className="font-display ml-2 text-sm font-bold text-[#6ab0e0]">{dish.nameEn}</span>
              <div className="mt-1 text-xs text-[#8a7d5e]">點擊正確的食材放進鍋裡（{pot.length}/{dish.needs.length}）</div>
            </div>
            <div className="relative mx-auto mb-4 flex min-h-36 max-w-md flex-col items-center justify-center rounded-2xl border border-[#4a3d28] bg-[radial-gradient(ellipse_at_center,#2a2115_0%,#120d07_70%)] p-4">
              <img src="/kitchen/ui-pot.svg" alt="" className="pointer-events-none absolute bottom-2 h-24 w-24 opacity-90" />
              <div className="relative z-10 flex min-h-16 flex-wrap items-center justify-center gap-2">
                {pot.length === 0
                  ? <span className="text-sm text-[#6b5f45]">鍋子空空如也…點下方食材下鍋</span>
                  : pot.map(id => {
                      const item = ingredientById(id)
                      return <FoodIcon key={id} src={item?.img} emoji={item?.emoji} alt={item?.zh} sizeClass="h-12 w-12" />
                    })}
              </div>
              {flash === 'ok' && (
                <div className="relative z-10 mt-2 flex items-center gap-2 text-lg font-black text-[#b8d47a]">
                  出爐了！ <FoodIcon src={dish.img} emoji={dish.emoji} sizeClass="h-10 w-10" />
                  {!isHost && <span className="text-sm text-[#6ab0e0]">送老師確認中…</span>}
                </div>
              )}
              {flash === 'no' && <div className="relative z-10 mt-2 text-sm font-bold text-[#e08a6a]">這個不是 {dish.name} 的食材！再想想</div>}
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {INGREDIENTS.map(i => (
                <button key={i.id} onClick={() => addIngredient(i.id)} disabled={pot.includes(i.id)}
                  className="flex flex-col items-center gap-0.5 rounded-xl border border-[#4a3d28] bg-[#1f1912] p-2 transition-all hover:border-[#8a6d2a] active:scale-95 disabled:opacity-30">
                  <FoodIcon src={i.img} emoji={i.emoji} alt={i.zh} sizeClass="h-10 w-10" />
                  <span className="font-display text-[10px] font-black text-[#e8dcb8]">{i.en}</span>
                  <span className="text-[10px] text-[#8a7d5e]">{i.zh}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#4a3d28] text-[#6b5f45]">
            {allDone ? (
              <span className="text-center">🎉 四道菜全部上桌！</span>
            ) : pending && !isHost ? (
              <span className="text-center text-[#6ab0e0]">已送出，等待老師確認上桌…</span>
            ) : (
              <span>👆 先從上面選一道想做的菜</span>
            )}
            <img src="/kitchen/ui-plate.svg" alt="" className="h-20 w-20 opacity-80" />
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="guild-panel p-4">
          <div className="mb-2 text-center text-sm font-bold text-[#c9b98a]">我的大圓桌</div>
          <div className="relative mx-auto flex h-52 w-52 items-center justify-center">
            <div className="absolute inset-0 rounded-full border-[10px] border-[#8a3a2e] bg-[radial-gradient(circle_at_40%_35%,#f8f0dc_0%,#e0cda8_55%,#c9a878_100%)] shadow-[0_10px_28px_rgba(0,0,0,0.55)]" />
            <div className="absolute inset-4 rounded-full border border-[#d4c4a0]/40" />
            <div className="relative z-10 flex max-w-[150px] flex-wrap items-center justify-center gap-2 p-2">
              {cookedDishes.length === 0 ? (
                <span className="px-4 text-center text-xs text-[#8a6d4a]">煮好的菜會擺上來！</span>
              ) : (
                cookedDishes.map(d => (
                  <FoodIcon key={d.id} src={d.img} emoji={d.emoji} alt={d.name} sizeClass="h-12 w-12" />
                ))
              )}
            </div>
          </div>
          <div className="mt-2 text-center text-xs text-[#6b5f45]">{cooked.length}/4 道菜</div>
        </div>

        {/* 教師總覽各隊 */}
        {isHost && (
          <div className="guild-panel p-4">
            <div className="mb-2 text-sm font-bold text-[#c9b98a]">全房間辦桌進度</div>
            {teamCards.length === 0 && <div className="text-xs text-[#6b5f45]">尚無學生回報進度（需線上房間才跨裝置同步）</div>}
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {teamCards.map(([key, t]) => (
                <div key={key} className="rounded-lg border border-[#4a3d28] bg-[#171209] px-2 py-2 text-xs">
                  <div className="flex justify-between font-bold text-[#f0e6c8]">
                    <span>{t.className}{t.studentName ? ` · ${t.studentName}` : ''}</span>
                    <span className="text-[#f0cd6b]">{t.cooked.length}/4</span>
                  </div>
                  <div className="mt-1 text-[#8a7d5e]">
                    {t.pending ? `⏳ 待確認：${DISHES.find(d => d.id === t.pending)?.name ?? t.pending}` : t.dishId ? `煮：${DISHES.find(d => d.id === t.dishId)?.name}` : '待命'}
                    {t.pot.length > 0 && ` · 鍋內 ${t.pot.length}`}
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded bg-[#2a2115]">
                    <div className="h-full bg-[#7a9e4e]" style={{ width: `${(t.cooked.length / DISHES.length) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {isHost && (
          <div className="guild-panel p-4">
            <div className="mb-2 text-sm font-bold text-[#c9b98a]">隊伍（加分用）</div>
            <div className="flex flex-wrap gap-1.5">
              {classes.map(c => (
                <button key={c.id} onClick={() => setClassId(c.id)} className={cn('rounded-lg border px-3 py-1.5 text-sm font-bold', effectiveClassId === c.id ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#a89a78]')}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {cooked.length > 0 && (
          <div className="guild-panel animate-glow border-[#8a6d2a] p-4">
            <div className="mb-2 text-sm font-bold text-[#f0cd6b]">🎤 上台發表句型卡</div>
            <div className="space-y-1.5">
              {sentences.map((s, i) => (
                <div key={i} className="rounded-lg bg-[#171209] px-3 py-2 font-display text-sm font-bold text-[#f0e6c8]">{s}</div>
              ))}
            </div>
            {allDone && isHost && (
              <button onClick={finish} disabled={!students.length} className="btn-gold mt-3 w-full py-2.5 text-base disabled:opacity-40">
                🏆 發表完成！全隊 +30 EXP
              </button>
            )}
            {allDone && !isHost && (
              <div className="mt-3 text-center text-xs text-[#8a7d5e]">四道菜完成！請上台發表，等老師給 EXP</div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
