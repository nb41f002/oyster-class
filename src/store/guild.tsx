import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { DollLook, FateRoll, GuildState, LevelEvent, Slot } from '@contracts/guild'
import { rollFate } from '@contracts/guild'
import { trpc } from '@/providers/trpc'
import { LOCAL_CODE, clearLocalRoom, isLocalMode, localGuild } from '@/lib/localGuild'

const ROOM_KEY = 'guild-room-code'
const NAME_KEY = 'guild-room-name'
const FATE_KEY = 'guild-fate-enabled'
const ROLE_KEY = 'guild-client-role'

export type ClientRole = 'host' | 'player'

// ---- tiny WebAudio chimes ----
let audioCtx: AudioContext | null = null
function beep(freqs: number[], dur = 0.09, type: OscillatorType = 'triangle', gap = 0.07) {
  try {
    audioCtx = audioCtx ?? new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const t0 = audioCtx.currentTime
    freqs.forEach((f, i) => {
      const o = audioCtx!.createOscillator()
      const g = audioCtx!.createGain()
      o.type = type
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t0 + i * gap)
      g.gain.exponentialRampToValueAtTime(0.18, t0 + i * gap + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * gap + dur)
      o.connect(g).connect(audioCtx!.destination)
      o.start(t0 + i * gap)
      o.stop(t0 + i * gap + dur + 0.05)
    })
  } catch { /* audio not available */ }
}
export const sfx = {
  gain: () => beep([880, 1174], 0.1),
  loss: () => beep([330, 247], 0.12, 'sawtooth'),
  levelup: () => beep([523, 659, 784, 1046, 1318], 0.16, 'triangle', 0.1),
  dice: () => beep([600, 900, 700], 0.06, 'square', 0.05),
  crit: () => beep([784, 988, 1175, 1568, 1976], 0.14, 'square', 0.08),
  quest: () => beep([659, 880, 1046], 0.12),
  loot: () => beep([784, 988, 1175, 1568], 0.12, 'triangle', 0.08),
  bossdown: () => beep([392, 523, 659, 784, 1046, 1318, 1568], 0.2, 'triangle', 0.12),
}

export interface FateDisplay {
  roll: FateRoll
  baseDelta: number
  finalDelta: number
  reason: string
  count: number
}

interface GuildCtx {
  roomCode: string | null
  roomName: string
  state: GuildState | null
  connected: boolean
  offline: boolean
  /** host=教師端（可看價格／後台）；player=學生端（互動、不可看價格） */
  role: ClientRole
  isHost: boolean
  setRole: (role: ClientRole) => void
  createRoom: (name: string) => Promise<void>
  joinRoom: (code: string, asRole?: ClientRole) => Promise<void>
  startOfflineDemo: (name?: string, asRole?: ClientRole) => void
  leaveRoom: () => void
  award: (classId: string, studentIds: string[], delta: number, reason: string) => void
  addStudents: (classId: string, names: string[]) => void
  removeStudent: (classId: string, studentId: string) => void
  renameStudent: (classId: string, studentId: string, name: string) => void
  setLook: (classId: string, studentId: string, look: DollLook) => void
  equip: (classId: string, studentId: string, slot: Slot, itemId: string | null) => void
  unlockItem: (classId: string, studentIds: string[], itemId: string) => void
  addQuest: (classId: string, title: string, desc: string, reward: number, opts?: { titleEn?: string; loot?: string; npcId?: string }) => void
  completeQuest: (questId: string) => void
  removeQuest: (questId: string) => void
  addClass: (name: string, subtitle: string, iconJobId: string) => void
  renameClass: (classId: string, name: string, subtitle: string) => void
  removeClass: (classId: string) => void
  setDay: (day: number) => void
  importState: (s: GuildState) => void
  resetAll: () => void
  levelUpQueue: LevelEvent[]
  dismissLevelUp: () => void
  fateEnabled: boolean
  setFateEnabled: (v: boolean) => void
  fateDisplay: FateDisplay | null
  bossJustDefeated: boolean
  dismissBossOverlay: () => void
  marketDraw: (ingredientId: string) => void
  marketGuess: (studentId: string, studentName: string, classId: string, price: number) => void
  marketReveal: (answerPrice: number) => void
  marketClear: () => void
  banquetUpsert: (progress: {
    classId: string
    className: string
    studentId?: string
    studentName?: string
    dishId: string | null
    pot: string[]
    cooked: string[]
    pending: string | null
  }) => void
  banquetConfirm: (key: string, dishId: string) => void
  banquetReject: (key: string) => void
  banquetResetAll: () => void
}

const Ctx = createContext<GuildCtx | null>(null)

export function GuildProvider({ children }: { children: React.ReactNode }) {
  const [roomCode, setRoomCode] = useState<string | null>(() => localStorage.getItem(ROOM_KEY))
  const [roomName, setRoomName] = useState<string>(() => localStorage.getItem(NAME_KEY) ?? '')
  const [state, setState] = useState<GuildState | null>(null)
  const [version, setVersion] = useState(0)
  const [connected, setConnected] = useState(false)
  const [levelUpQueue, setLevelUpQueue] = useState<LevelEvent[]>([])
  const [fateEnabled, setFateEnabledState] = useState(() => localStorage.getItem(FATE_KEY) !== '0')
  const [fateDisplay, setFateDisplay] = useState<FateDisplay | null>(null)
  const [bossJustDefeated, setBossJustDefeated] = useState(false)
  const [role, setRoleState] = useState<ClientRole>(() => {
    const r = localStorage.getItem(ROLE_KEY)
    return r === 'player' ? 'player' : 'host'
  })
  const seenEvents = useRef<Set<string>>(new Set())
  const bootstrapped = useRef(false)

  const offline = isLocalMode(roomCode)
  const isHost = role === 'host'

  const setRole = useCallback((r: ClientRole) => {
    setRoleState(r)
    localStorage.setItem(ROLE_KEY, r)
  }, [])

  const applyState = useCallback((s: GuildState, v: number, name?: string) => {
    setState(prev => {
      const fresh = s.levelEvents.filter(e => !seenEvents.current.has(e.id))
      if (bootstrapped.current && fresh.length) {
        fresh.forEach(e => seenEvents.current.add(e.id))
        setTimeout(() => {
          setLevelUpQueue(q => [...q, ...fresh.reverse()])
          sfx.levelup()
        }, 300)
      } else {
        s.levelEvents.forEach(e => seenEvents.current.add(e.id))
      }
      // boss 剛被討伐
      if (prev && !prev.boss.defeated && s.boss.defeated) {
        setTimeout(() => {
          setBossJustDefeated(true)
          sfx.bossdown()
        }, 600)
      }
      bootstrapped.current = true
      if (prev) {
        const prevExp = Object.values(prev.students).flat().reduce((a, b) => a + b.exp, 0)
        const nextExp = Object.values(s.students).flat().reduce((a, b) => a + b.exp, 0)
        if (nextExp > prevExp) sfx.gain()
        else if (nextExp < prevExp) sfx.loss()
      }
      return s
    })
    setVersion(v)
    if (name !== undefined) {
      setRoomName(name)
      localStorage.setItem(NAME_KEY, name)
    }
    setConnected(true)
  }, [])

  // 本機離線：進入時直接載入 localStorage，不打 tRPC
  useEffect(() => {
    if (!roomCode || !offline || state) return
    const room = localGuild.join()
    applyState(room.state, room.version, room.name)
  }, [roomCode, offline, state, applyState])

  const joinQuery = trpc.guild.join.useQuery(
    { code: roomCode ?? '' },
    { enabled: !!roomCode && !state && !offline, retry: 1, refetchOnWindowFocus: false },
  )
  useEffect(() => {
    if (joinQuery.data) applyState(joinQuery.data.state, joinQuery.data.version, joinQuery.data.name)
  }, [joinQuery.data, applyState])
  useEffect(() => {
    if (joinQuery.error) {
      setConnected(false)
      localStorage.removeItem(ROOM_KEY)
      setRoomCode(null)
    }
  }, [joinQuery.error])

  const syncQuery = trpc.guild.sync.useQuery(
    { code: roomCode ?? '', version },
    { enabled: !!roomCode && !!state && !offline, refetchInterval: 2000, refetchIntervalInBackground: false, refetchOnWindowFocus: false },
  )
  useEffect(() => {
    if (syncQuery.data?.state) applyState(syncQuery.data.state, syncQuery.data.version, syncQuery.data.name)
    if (syncQuery.data) setConnected(true)
  }, [syncQuery.data, applyState])
  useEffect(() => {
    if (syncQuery.error) setConnected(false)
  }, [syncQuery.error])

  const createRoomMutation = trpc.guild.create.useMutation()
  const awardM = trpc.guild.award.useMutation()
  const addStudentsM = trpc.guild.addStudents.useMutation()
  const removeStudentM = trpc.guild.removeStudent.useMutation()
  const renameStudentM = trpc.guild.renameStudent.useMutation()
  const setLookM = trpc.guild.setLook.useMutation()
  const equipM = trpc.guild.equip.useMutation()
  const unlockItemM = trpc.guild.unlockItem.useMutation()
  const addQuestM = trpc.guild.addQuest.useMutation()
  const completeQuestM = trpc.guild.completeQuest.useMutation()
  const removeQuestM = trpc.guild.removeQuest.useMutation()
  const addClassM = trpc.guild.addClass.useMutation()
  const renameClassM = trpc.guild.renameClass.useMutation()
  const removeClassM = trpc.guild.removeClass.useMutation()
  const setDayM = trpc.guild.setDay.useMutation()
  const importStateM = trpc.guild.importState.useMutation()
  const resetM = trpc.guild.resetRoom.useMutation()
  const marketDrawM = trpc.guild.marketDraw.useMutation()
  const marketGuessM = trpc.guild.marketGuess.useMutation()
  const marketRevealM = trpc.guild.marketReveal.useMutation()
  const marketClearM = trpc.guild.marketClear.useMutation()
  const banquetUpsertM = trpc.guild.banquetUpsert.useMutation()
  const banquetConfirmM = trpc.guild.banquetConfirm.useMutation()
  const banquetRejectM = trpc.guild.banquetReject.useMutation()
  const banquetResetAllM = trpc.guild.banquetResetAll.useMutation()

  const createRoom = useCallback(async (name: string) => {
    const res = await createRoomMutation.mutateAsync({ name })
    clearLocalRoom()
    setRole('host')
    localStorage.setItem(ROOM_KEY, res.code)
    setRoomCode(res.code)
    applyState(res.state, res.version, res.name)
  }, [createRoomMutation, applyState, setRole])

  const joinClient = trpc.useUtils().guild.join
  const joinRoom = useCallback(async (code: string, asRole: ClientRole = 'player') => {
    setRole(asRole)
    if (code.toUpperCase() === LOCAL_CODE) {
      const res = localGuild.join()
      localStorage.setItem(ROOM_KEY, LOCAL_CODE)
      setRoomCode(LOCAL_CODE)
      applyState(res.state, res.version, res.name)
      return
    }
    clearLocalRoom()
    const res = await joinClient.fetch({ code: code.toUpperCase() })
    localStorage.setItem(ROOM_KEY, res.code)
    setRoomCode(res.code)
    applyState(res.state, res.version, res.name)
  }, [joinClient, applyState, setRole])

  const startOfflineDemo = useCallback((name = '本機演示公會', asRole: ClientRole = 'host') => {
    setRole(asRole)
    const res = localGuild.create(name)
    localStorage.setItem(ROOM_KEY, LOCAL_CODE)
    setRoomCode(LOCAL_CODE)
    applyState(res.state, res.version, res.name)
  }, [applyState, setRole])

  const leaveRoom = useCallback(() => {
    localStorage.removeItem(ROOM_KEY)
    clearLocalRoom()
    setRoomCode(null)
    setState(null)
    setVersion(0)
    seenEvents.current = new Set()
    bootstrapped.current = false
    window.location.reload()
  }, [])

  const run = useCallback(<T extends { version: number; state: GuildState }>(p: Promise<T>) => {
    p.then(res => applyState(res.state, res.version)).catch(() => setConnected(false))
  }, [applyState])

  const applyLocal = useCallback((res: { version: number; state: GuildState; name: string }) => {
    applyState(res.state, res.version, res.name)
  }, [applyState])

  const award = useCallback((classId: string, studentIds: string[], delta: number, reason: string) => {
    if (!roomCode || !studentIds.length) return
    const doAward = (finalDelta: number, finalReason: string) => {
      if (offline) applyLocal(localGuild.award(classId, studentIds, finalDelta, finalReason))
      else run(awardM.mutateAsync({ code: roomCode, classId, studentIds, delta: finalDelta, reason: finalReason }))
    }
    // 命運一擲：正向判定自動擲骰加成
    if (delta > 0 && fateEnabled) {
      const roll = rollFate()
      const finalDelta = Math.round((delta * roll.mult) / 5) * 5
      sfx.dice()
      setFateDisplay({ roll, baseDelta: delta, finalDelta, reason, count: studentIds.length })
      if (roll.mult >= 2) sfx.crit()
      setTimeout(() => {
        setFateDisplay(null)
        doAward(finalDelta, roll.mult > 1 ? `${reason}｜命運×${roll.mult}` : reason)
      }, 1500)
      return
    }
    doAward(delta, reason)
  }, [roomCode, awardM, run, fateEnabled, offline, applyLocal])

  const addStudents = useCallback((classId: string, names: string[]) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.addStudents(classId, names))
    else run(addStudentsM.mutateAsync({ code: roomCode, classId, names }))
  }, [roomCode, addStudentsM, run, offline, applyLocal])

  const removeStudent = useCallback((classId: string, studentId: string) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.removeStudent(classId, studentId))
    else run(removeStudentM.mutateAsync({ code: roomCode, classId, studentId }))
  }, [roomCode, removeStudentM, run, offline, applyLocal])

  const renameStudent = useCallback((classId: string, studentId: string, name: string) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.renameStudent(classId, studentId, name))
    else run(renameStudentM.mutateAsync({ code: roomCode, classId, studentId, name }))
  }, [roomCode, renameStudentM, run, offline, applyLocal])

  const setLook = useCallback((classId: string, studentId: string, look: DollLook) => {
    if (!roomCode) return
    setState(prev => {
      if (!prev) return prev
      const students = { ...prev.students }
      students[classId] = (students[classId] ?? []).map(st => (st.id === studentId ? { ...st, look } : st))
      return { ...prev, students }
    })
    if (offline) applyLocal(localGuild.setLook(classId, studentId, look))
    else run(setLookM.mutateAsync({ code: roomCode, classId, studentId, look }))
  }, [roomCode, setLookM, run, offline, applyLocal])

  const equip = useCallback((classId: string, studentId: string, slot: Slot, itemId: string | null) => {
    if (!roomCode) return
    setState(prev => {
      if (!prev) return prev
      const students = { ...prev.students }
      students[classId] = (students[classId] ?? []).map(st => {
        if (st.id !== studentId) return st
        const equipped = { ...st.equipped }
        if (itemId === null) delete equipped[slot]
        else equipped[slot] = itemId
        return { ...st, equipped }
      })
      return { ...prev, students }
    })
    if (offline) applyLocal(localGuild.equip(classId, studentId, slot, itemId))
    else run(equipM.mutateAsync({ code: roomCode, classId, studentId, slot, itemId }))
  }, [roomCode, equipM, run, offline, applyLocal])

  const unlockItem = useCallback((classId: string, studentIds: string[], itemId: string) => {
    if (!roomCode) return
    sfx.loot()
    if (offline) applyLocal(localGuild.unlockItem(classId, studentIds, itemId))
    else run(unlockItemM.mutateAsync({ code: roomCode, classId, studentIds, itemId }))
  }, [roomCode, unlockItemM, run, offline, applyLocal])

  const addQuest = useCallback((classId: string, title: string, desc: string, reward: number, opts?: { titleEn?: string; loot?: string; npcId?: string }) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.addQuest(classId, title, desc, reward, opts))
    else run(addQuestM.mutateAsync({ code: roomCode, classId, title, desc, reward, titleEn: opts?.titleEn, loot: opts?.loot, npcId: opts?.npcId }))
  }, [roomCode, addQuestM, run, offline, applyLocal])

  const completeQuest = useCallback((questId: string) => {
    if (!roomCode) return
    sfx.quest()
    if (offline) applyLocal(localGuild.completeQuest(questId))
    else run(completeQuestM.mutateAsync({ code: roomCode, questId }))
  }, [roomCode, completeQuestM, run, offline, applyLocal])

  const removeQuest = useCallback((questId: string) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.removeQuest(questId))
    else run(removeQuestM.mutateAsync({ code: roomCode, questId }))
  }, [roomCode, removeQuestM, run, offline, applyLocal])

  const addClass = useCallback((name: string, subtitle: string, iconJobId: string) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.addClass(name, subtitle, iconJobId))
    else run(addClassM.mutateAsync({ code: roomCode, name, subtitle, iconJobId }))
  }, [roomCode, addClassM, run, offline, applyLocal])

  const renameClass = useCallback((classId: string, name: string, subtitle: string) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.renameClass(classId, name, subtitle))
    else run(renameClassM.mutateAsync({ code: roomCode, classId, name, subtitle }))
  }, [roomCode, renameClassM, run, offline, applyLocal])

  const removeClass = useCallback((classId: string) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.removeClass(classId))
    else run(removeClassM.mutateAsync({ code: roomCode, classId }))
  }, [roomCode, removeClassM, run, offline, applyLocal])

  const setDay = useCallback((day: number) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.setDay(day))
    else run(setDayM.mutateAsync({ code: roomCode, day }))
  }, [roomCode, setDayM, run, offline, applyLocal])

  const importState = useCallback((s: GuildState) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.importState(s))
    else run(importStateM.mutateAsync({ code: roomCode, state: s }))
  }, [roomCode, importStateM, run, offline, applyLocal])

  const resetAll = useCallback(() => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.resetRoom())
    else run(resetM.mutateAsync({ code: roomCode }))
  }, [roomCode, resetM, run, offline, applyLocal])

  const dismissLevelUp = useCallback(() => setLevelUpQueue(q => q.slice(1)), [])
  const setFateEnabled = useCallback((v: boolean) => {
    setFateEnabledState(v)
    localStorage.setItem(FATE_KEY, v ? '1' : '0')
  }, [])
  const dismissBossOverlay = useCallback(() => setBossJustDefeated(false), [])

  const marketDraw = useCallback((ingredientId: string) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.marketDraw(ingredientId))
    else run(marketDrawM.mutateAsync({ code: roomCode, ingredientId }))
  }, [roomCode, offline, applyLocal, run, marketDrawM])

  const marketGuess = useCallback((studentId: string, studentName: string, classId: string, price: number) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.marketGuess(studentId, studentName, classId, price))
    else run(marketGuessM.mutateAsync({ code: roomCode, studentId, studentName, classId, price }))
  }, [roomCode, offline, applyLocal, run, marketGuessM])

  const marketReveal = useCallback((answerPrice: number) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.marketReveal(answerPrice))
    else run(marketRevealM.mutateAsync({ code: roomCode, answerPrice }))
  }, [roomCode, offline, applyLocal, run, marketRevealM])

  const marketClear = useCallback(() => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.marketClear())
    else run(marketClearM.mutateAsync({ code: roomCode }))
  }, [roomCode, offline, applyLocal, run, marketClearM])

  const banquetUpsert = useCallback((progress: {
    classId: string
    className: string
    studentId?: string
    studentName?: string
    dishId: string | null
    pot: string[]
    cooked: string[]
    pending: string | null
  }) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.banquetUpsert(progress))
    else run(banquetUpsertM.mutateAsync({ code: roomCode, ...progress }))
  }, [roomCode, offline, applyLocal, run, banquetUpsertM])

  const banquetConfirm = useCallback((key: string, dishId: string) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.banquetConfirm(key, dishId))
    else run(banquetConfirmM.mutateAsync({ code: roomCode, key, dishId }))
  }, [roomCode, offline, applyLocal, run, banquetConfirmM])

  const banquetReject = useCallback((key: string) => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.banquetReject(key))
    else run(banquetRejectM.mutateAsync({ code: roomCode, key }))
  }, [roomCode, offline, applyLocal, run, banquetRejectM])

  const banquetResetAll = useCallback(() => {
    if (!roomCode) return
    if (offline) applyLocal(localGuild.banquetResetAll())
    else run(banquetResetAllM.mutateAsync({ code: roomCode }))
  }, [roomCode, offline, applyLocal, run, banquetResetAllM])

  const value = useMemo<GuildCtx>(() => ({
    roomCode, roomName, state, connected, offline,
    role, isHost, setRole,
    createRoom, joinRoom, startOfflineDemo, leaveRoom,
    award, addStudents, removeStudent, renameStudent, setLook, equip, unlockItem,
    addQuest, completeQuest, removeQuest, addClass, renameClass, removeClass, setDay,
    importState, resetAll, levelUpQueue, dismissLevelUp,
    fateEnabled, setFateEnabled, fateDisplay, bossJustDefeated, dismissBossOverlay,
    marketDraw, marketGuess, marketReveal, marketClear,
    banquetUpsert, banquetConfirm, banquetReject, banquetResetAll,
  }), [roomCode, roomName, state, connected, offline, role, isHost, setRole, createRoom, joinRoom, startOfflineDemo, leaveRoom, award, addStudents, removeStudent, renameStudent, setLook, equip, unlockItem, addQuest, completeQuest, removeQuest, addClass, renameClass, removeClass, setDay, importState, resetAll, levelUpQueue, dismissLevelUp, fateEnabled, setFateEnabled, fateDisplay, bossJustDefeated, dismissBossOverlay, marketDraw, marketGuess, marketReveal, marketClear, banquetUpsert, banquetConfirm, banquetReject, banquetResetAll])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useGuild() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useGuild must be used within GuildProvider')
  return ctx
}
