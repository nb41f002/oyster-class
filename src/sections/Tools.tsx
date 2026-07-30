import { useEffect, useMemo, useRef, useState } from 'react'
import { useGuild, sfx } from '@/store/guild'
import { challengesForDay, getLevel, type Challenge, type Student } from '@contracts/guild'
import PaperDoll from '@/components/PaperDoll'
import { cn } from '@/lib/utils'
import { Dices, Timer, Users, Play, Pause, RotateCcw, Swords } from 'lucide-react'

const DICE = [4, 6, 8, 10, 12, 20]

export default function Tools() {
  return (
    <div className="space-y-5">
      <h1 className="flex items-center gap-2 text-2xl font-black text-[#f0e6c8]">
        <Dices size={22} className="text-[#d4a437]" /> 命運祭壇
      </h1>
      <FateChallenge />
      <div className="grid gap-5 xl:grid-cols-3">
        <DiceAltar />
        <FatePicker />
        <CountdownTimer />
      </div>
    </div>
  )
}

/** 命運挑戰：抽出一位勇者＋一張課程挑戰卡，老師判定成功直接加 EXP（含命運一擲） */
function FateChallenge() {
  const { state, award } = useGuild()
  const classes = state?.classes ?? []
  const day = state?.day ?? 1
  const [classId, setClassId] = useState('')
  const effectiveClassId = classId || classes[0]?.id || ''
  const students = state?.students[effectiveClassId] ?? []

  const [hero, setHero] = useState<Student | null>(null)
  const [card, setCard] = useState<Challenge | null>(null)
  const [rolling, setRolling] = useState(false)
  const [done, setDone] = useState(false)

  const pool = useMemo(() => challengesForDay(day), [day])

  const draw = () => {
    if (!students.length || rolling) return
    sfx.dice()
    setRolling(true)
    setDone(false)
    setCard(pool[Math.floor(Math.random() * pool.length)])
    let ticks = 0
    const iv = setInterval(() => {
      setHero(students[Math.floor(Math.random() * students.length)])
      ticks++
      if (ticks > 14) {
        clearInterval(iv)
        setHero(students[Math.floor(Math.random() * students.length)])
        setCard(pool[Math.floor(Math.random() * pool.length)])
        setRolling(false)
        sfx.levelup()
      }
    }, 80)
  }

  const success = () => {
    if (!hero || !card) return
    award(effectiveClassId, [hero.id], card.exp, `命運挑戰：${card.text}`)
    setDone(true)
  }

  return (
    <div className="guild-panel rpg-frame p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-black text-[#e8dcb8]"><Swords size={17} className="text-[#d4a437]" /> 命運挑戰</h2>
        <div className="flex flex-wrap gap-1.5">
          {classes.map(c => (
            <button key={c.id} onClick={() => { setClassId(c.id); setHero(null); setDone(false) }} className={cn('rounded-lg border px-3 py-1.5 text-sm font-bold', effectiveClassId === c.id ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#a89a78]')}>
              {c.name}
            </button>
          ))}
        </div>
      </div>
      <div className="grid items-stretch gap-4 sm:grid-cols-[auto_1fr_auto]">
        <div className={cn('flex w-44 flex-col items-center justify-center gap-1.5 rounded-xl border p-4 transition-all', hero && !rolling ? 'animate-glow border-[#d4a437] bg-[#2a2115]' : 'border-[#3a2f1d] bg-[#171209]')}>
          {hero ? (
            <>
              <PaperDoll equipped={hero.equipped} look={hero.look} className={cn('w-24', rolling && 'opacity-70')} />
              <div className="text-base font-black text-[#f0e6c8]">{hero.name}</div>
              <div className="text-[11px] text-[#a89a78]">Lv.{getLevel(hero.exp).lv}</div>
            </>
          ) : (
            <span className="text-sm text-[#6b5f45]">誰會接受挑戰？</span>
          )}
        </div>
        <div className={cn('flex flex-col items-center justify-center gap-2 rounded-xl border p-5 text-center', card && !rolling ? 'border-[#8a6d2a] bg-[#241d14]' : 'border-[#3a2f1d] bg-[#171209]')}>
          {card ? (
            <>
              <div className="text-xs font-bold tracking-wider text-[#8a7d5e]">DAY {day} 挑戰卡</div>
              <div className="text-xl font-black text-[#f0e6c8]">{card.text}</div>
              <div className="font-display text-sm font-bold text-[#6ab0e0]">{card.textEn}</div>
              <div className="font-display text-sm font-black text-[#f0cd6b]">成功 +{card.exp} EXP</div>
            </>
          ) : (
            <span className="text-sm text-[#6b5f45]">抽出今天的課程挑戰！</span>
          )}
        </div>
        <div className="flex flex-col justify-center gap-2">
          <button onClick={draw} disabled={!students.length || rolling} className="btn-gold px-5 py-2.5 text-base disabled:opacity-50">
            🎲 抽挑戰！
          </button>
          <button onClick={success} disabled={!hero || !card || rolling || done} className="rounded-xl border border-[#5d8a3c] bg-[#22301a] px-5 py-2.5 font-bold text-[#b8d47a] transition-all hover:bg-[#2c3d20] active:scale-95 disabled:opacity-40">
            ⚔️ {done ? '已判定成功！' : '挑戰成功！'}
          </button>
          <button onClick={draw} disabled={!hero || rolling} className="btn-ghost-dark px-5 py-2 text-sm disabled:opacity-40">
            換一位 / 換一張
          </button>
        </div>
      </div>
    </div>
  )
}

function DiceAltar() {
  const [sides, setSides] = useState(20)
  const [count, setCount] = useState(1)
  const [rolling, setRolling] = useState(false)
  const [results, setResults] = useState<number[]>([])

  const roll = () => {
    if (rolling) return
    sfx.dice()
    setRolling(true)
    let ticks = 0
    const iv = setInterval(() => {
      setResults(Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides)))
      ticks++
      if (ticks > 8) {
        clearInterval(iv)
        setResults(Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides)))
        setRolling(false)
      }
    }, 60)
  }

  const total = results.reduce((a, b) => a + b, 0)

  return (
    <div className="guild-panel rpg-frame flex flex-col p-5">
      <h2 className="mb-3 flex items-center gap-2 font-black text-[#e8dcb8]"><Dices size={17} className="text-[#d4a437]" /> 命運骰子</h2>
      <div className="mb-3 grid grid-cols-6 gap-1.5">
        {DICE.map(d => (
          <button
            key={d}
            onClick={() => setSides(d)}
            className={cn(
              'font-display rounded-lg border py-1.5 text-sm font-black transition-all active:scale-95',
              sides === d ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#a89a78] hover:text-[#d8cba8]',
            )}
          >
            d{d}
          </button>
        ))}
      </div>
      <div className="mb-4 flex items-center gap-2 text-sm text-[#a89a78]">
        骰數
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n} onClick={() => setCount(n)} className={cn('font-display h-7 w-7 rounded-lg border text-sm font-bold', count === n ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#a89a78]')}>
            {n}
          </button>
        ))}
      </div>
      <button onClick={roll} className="btn-gold mb-4 w-full py-2.5 text-base">🎲 擲骰！</button>
      <div className="flex flex-1 flex-wrap items-center justify-center gap-3 rounded-xl border border-[#3a2f1d] bg-[#171209] p-4">
        {results.length === 0 ? (
          <span className="text-sm text-[#6b5f45]">等待命運的裁決…</span>
        ) : (
          <>
            {results.map((r, i) => (
              <div key={i} className={cn('font-display flex h-16 w-16 items-center justify-center rounded-2xl border-2 text-2xl font-black', rolling && 'animate-dice', r === sides ? 'border-[#f0cd6b] bg-[#3a2f1d] text-[#f0cd6b] shadow-[0_0_16px_rgba(212,164,55,0.5)]' : r === 1 ? 'border-[#a8553a] bg-[#2e1d14] text-[#e08a6a]' : 'border-[#4a3d28] bg-[#241d14] text-[#e8dcb8]')}>
                {r}
              </div>
            ))}
            {count > 1 && !rolling && <div className="w-full text-center text-sm text-[#a89a78]">合計 <span className="font-display font-black text-[#f0cd6b]">{total}</span></div>}
          </>
        )}
      </div>
    </div>
  )
}

function FatePicker() {
  const { state } = useGuild()
  const classes = state?.classes ?? []
  const [classId, setClassId] = useState('')
  const [picking, setPicking] = useState(false)
  const [current, setCurrent] = useState<string | null>(null)
  const [winner, setWinner] = useState<string | null>(null)
  const effectiveClassId = classId || classes[0]?.id || ''
  const students = state?.students[effectiveClassId] ?? []
  const byId = useMemo(() => Object.fromEntries(students.map(s => [s.id, s])), [students])

  const pick = () => {
    if (!students.length || picking) return
    sfx.dice()
    setPicking(true)
    setWinner(null)
    let ticks = 0
    const iv = setInterval(() => {
      setCurrent(students[Math.floor(Math.random() * students.length)].id)
      ticks++
      if (ticks > 18) {
        clearInterval(iv)
        const w = students[Math.floor(Math.random() * students.length)]
        setCurrent(w.id)
        setWinner(w.id)
        setPicking(false)
        sfx.levelup()
      }
    }, 90)
  }

  const shown = current ? byId[current] : null

  return (
    <div className="guild-panel rpg-frame flex flex-col p-5">
      <h2 className="mb-3 flex items-center gap-2 font-black text-[#e8dcb8]"><Users size={17} className="text-[#d4a437]" /> 命運抽籤</h2>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {classes.map(c => (
          <button key={c.id} onClick={() => { setClassId(c.id); setCurrent(null); setWinner(null) }} className={cn('rounded-lg border px-3 py-1.5 text-sm font-bold', effectiveClassId === c.id ? 'border-[#d4a437] bg-[#3a2f1d] text-[#f0cd6b]' : 'border-[#4a3d28] text-[#a89a78]')}>
            {c.name}
          </button>
        ))}
      </div>
      <button onClick={pick} disabled={!students.length || picking} className="btn-gold mb-4 w-full py-2.5 text-base">
        ⚡ 抽出天選之人！
      </button>
      <div className={cn('flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border p-5 transition-all', winner ? 'animate-glow border-[#d4a437] bg-[#2a2115]' : 'border-[#3a2f1d] bg-[#171209]')}>
        {!students.length ? (
          <span className="text-sm text-[#6b5f45]">此隊伍尚無勇者</span>
        ) : !shown ? (
          <span className="text-sm text-[#6b5f45]">誰會被命運選中呢…</span>
        ) : (
          <>
            <PaperDoll equipped={shown.equipped} look={shown.look} className={cn('w-32 transition-all', picking && 'opacity-70')} />
            <div className={cn('text-xl font-black', winner ? 'gold-text' : 'text-[#e8dcb8]')}>{shown.name}</div>
            {winner && (
              <div className="text-xs text-[#a89a78]">
                Lv.{getLevel(shown.exp).lv} · {shown.exp} EXP
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function CountdownTimer() {
  const [minutes, setMinutes] = useState('5')
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [running, setRunning] = useState(false)
  const ivRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (running) {
      ivRef.current = setInterval(() => {
        setSecondsLeft(s => {
          if (s <= 1) {
            setRunning(false)
            sfx.levelup()
            return 0
          }
          return s - 1
        })
      }, 1000)
    }
    return () => { if (ivRef.current) clearInterval(ivRef.current) }
  }, [running])

  const start = () => {
    if (secondsLeft === 0) {
      const m = Math.max(0, parseInt(minutes, 10) || 0)
      if (!m) return
      setSecondsLeft(m * 60)
    }
    setRunning(true)
  }
  const reset = () => {
    setRunning(false)
    setSecondsLeft(0)
  }

  const mm = Math.floor(secondsLeft / 60).toString().padStart(2, '0')
  const ss = (secondsLeft % 60).toString().padStart(2, '0')
  const urgent = secondsLeft > 0 && secondsLeft <= 10

  return (
    <div className="guild-panel rpg-frame flex flex-col p-5">
      <h2 className="mb-3 flex items-center gap-2 font-black text-[#e8dcb8]"><Timer size={17} className="text-[#d4a437]" /> 沙漏計時器</h2>
      <div className="mb-4 flex items-center gap-2 text-sm text-[#a89a78]">
        設定
        <input
          value={minutes}
          onChange={e => setMinutes(e.target.value.replace(/[^0-9]/g, ''))}
          disabled={running || secondsLeft > 0}
          className="font-display w-20 rounded-lg border border-[#4a3d28] bg-[#1a150e] px-3 py-1.5 text-center font-bold text-[#f0e6c8] focus:border-[#d4a437] focus:outline-none disabled:opacity-50"
        />
        分鐘
        <div className="flex gap-1">
          {[1, 3, 5, 10].map(m => (
            <button key={m} onClick={() => { setMinutes(String(m)); reset() }} className="btn-ghost-dark px-2 py-1 text-xs">{m}′</button>
          ))}
        </div>
      </div>
      <div className={cn('flex flex-1 flex-col items-center justify-center gap-4 rounded-xl border p-6', urgent ? 'animate-glow border-[#a8553a] bg-[#2e1d14]' : 'border-[#3a2f1d] bg-[#171209]')}>
        <div className={cn('font-display text-6xl font-black tracking-wider', urgent ? 'text-[#e08a6a]' : 'text-[#f0e6c8]')}>
          {mm}:{ss}
        </div>
        <div className="flex gap-2">
          {!running ? (
            <button onClick={start} className="btn-gold px-5 py-2"><Play size={15} /> 開始</button>
          ) : (
            <button onClick={() => setRunning(false)} className="btn-ghost-dark px-5 py-2"><Pause size={15} /> 暫停</button>
          )}
          <button onClick={reset} className="btn-ghost-dark px-5 py-2"><RotateCcw size={15} /> 歸零</button>
        </div>
      </div>
    </div>
  )
}
