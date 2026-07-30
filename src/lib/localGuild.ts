/**
 * 本機離線公會引擎：邏輯對齊 api/guildRouter.ts，狀態存 localStorage。
 * 用於無 MySQL / 無法連線時驗證 UI 與紙娃娃。
 */
import {
  BOSS_TITLES,
  CLASS_COLORS,
  STARTER_ITEMS,
  bossHpForDay,
  banquetKey,
  emptyBanquetState,
  emptyKitchenState,
  emptyMarketRound,
  getLevel,
  ingredientById,
  itemById,
  migrateLook,
  newBossForDay,
  npcById,
  randomLook,
  scoreMarketGuesses,
  uid,
  type ClassRoom,
  type DollLook,
  type GuildState,
  type LevelEvent,
  type LogKind,
  type Slot,
  type Student,
} from '@contracts/guild'

export const LOCAL_CODE = 'LOCAL'
export const LOCAL_STATE_KEY = 'guild-local-state'
export const LOCAL_NAME_KEY = 'guild-local-name'
export const LOCAL_MODE_KEY = 'guild-local-mode'

const MAX_LOGS = 300
const MAX_LEVEL_EVENTS = 60

export function isLocalMode(code?: string | null): boolean {
  return code === LOCAL_CODE || localStorage.getItem(LOCAL_MODE_KEY) === '1'
}

export function defaultState(): GuildState {
  const c1 = uid()
  const c2 = uid()
  return {
    classes: [
      { id: c1, name: '竹筍勇者團', subtitle: '高年級', iconJobId: 'team-bamboo', color: '#7a9e4e' },
      { id: c2, name: '鮮蚵勇者團', subtitle: '中低年級', iconJobId: 'team-oyster', color: '#d4a437' },
    ],
    students: { [c1]: [], [c2]: [] },
    quests: [],
    logs: [
      { id: uid(), ts: Date.now(), classId: c1, text: '公會大門已開啟，歡迎各位小勇者前來冒險！', kind: 'system' },
      { id: uid(), ts: Date.now(), classId: c1, text: '⚔️ 金湯匙御廚霸佔了傳說食譜！全公會一起賺取 EXP 就能削弱他——討伐開始！', kind: 'boss' },
      { id: uid(), ts: Date.now(), classId: c1, text: '💾 本機離線演示模式：資料存在瀏覽器，不需 MySQL。', kind: 'system' },
    ],
    levelEvents: [],
    boss: newBossForDay(1),
    day: 1,
    kitchen: emptyKitchenState(),
  }
}

/** 種子學生：直接可測三件背裝 */
function seedDemoStudents(state: GuildState) {
  const classId = state.classes[0]?.id
  if (!classId) return
  if ((state.students[classId] ?? []).length) return

  const allItems = [
    'wings-angel', 'wings-bamboo', 'reunion-platter',
    'bandana', 'chef-hat', 'magic-chopsticks', 'golden-spoon',
    'crystal-bowl', 'iron-wok', 'recipe',
  ]
  const mk = (name: string, back?: string, extra: Partial<Student> = {}): Student => ({
    id: uid(),
    name,
    exp: 120,
    look: randomLook(),
    unlocked: [...allItems],
    equipped: back ? { back } : {},
    createdAt: Date.now(),
    ...extra,
  })

  state.students[classId] = [
    mk('白翼測試員', 'wings-angel'),
    mk('竹翼測試員', 'wings-bamboo'),
    mk('大盤測試員', 'reunion-platter'),
    mk('素顏小蚵'),
  ]
  log(state, classId, '🧪 已加入 4 位測試勇者（含三件背裝），點學生卡可看紙娃娃。', 'system')
}

export function normalize(s: GuildState): GuildState {
  if (typeof s.day !== 'number') s.day = 1
  if (!s.boss || typeof s.boss.hp !== 'number') s.boss = newBossForDay(s.day)
  if (!s.levelEvents) s.levelEvents = []
  if (!s.kitchen) s.kitchen = emptyKitchenState()
  if (!s.kitchen.market) s.kitchen.market = emptyMarketRound()
  if (!Array.isArray(s.kitchen.market.guesses)) s.kitchen.market.guesses = []
  if (!s.kitchen.banquet) s.kitchen.banquet = emptyBanquetState()
  if (!s.kitchen.banquet.teams) s.kitchen.banquet.teams = {}
  for (const list of Object.values(s.students ?? {})) {
    for (const st of list) {
      st.look = migrateLook(st.look ?? randomLook())
      if (!st.unlocked) st.unlocked = []
      if (!st.equipped) st.equipped = {}
    }
  }
  return s
}

function log(state: GuildState, classId: string, text: string, kind: LogKind) {
  state.logs = [{ id: uid(), ts: Date.now(), classId, text, kind }, ...state.logs].slice(0, MAX_LOGS)
}

function awardExp(state: GuildState, classId: string, studentIds: string[], delta: number, reason: string) {
  const ups: LevelEvent[] = []
  const list = state.students[classId] ?? []
  for (const st of list) {
    if (!studentIds.includes(st.id)) continue
    const oldLv = getLevel(st.exp)
    st.exp = Math.max(0, st.exp + delta)
    const newLv = getLevel(st.exp)
    log(
      state,
      classId,
      delta >= 0
        ? `「${st.name}」${reason ? `因【${reason}】` : ''}獲得 ${delta} EXP！`
        : `「${st.name}」${reason ? `因【${reason}】` : ''}失去 ${-delta} EXP……`,
      delta >= 0 ? 'gain' : 'loss',
    )
    if (newLv.lv > oldLv.lv) {
      const ev: LevelEvent = { id: uid(), studentId: st.id, studentName: st.name, newLevel: newLv.lv, newTitle: newLv.title, ts: Date.now() }
      ups.push(ev)
      log(state, classId, `🎉「${st.name}」升上 Lv.${newLv.lv}，晉升為【${newLv.title}】！`, 'level')
    }
  }
  if (ups.length) state.levelEvents = [...ups, ...state.levelEvents].slice(0, MAX_LEVEL_EVENTS)
  if (delta > 0 && studentIds.length && !state.boss.defeated) {
    state.boss.hp = Math.max(0, state.boss.hp - delta * studentIds.length)
    if (state.boss.hp === 0) {
      state.boss.defeated = true
      state.boss.defeatedAt = Date.now()
      if (state.day >= 5) {
        const spoon = itemById('golden-spoon')
        for (const stList of Object.values(state.students)) {
          for (const st of stList) {
            if (spoon && !st.unlocked.includes(spoon.id)) st.unlocked.push(spoon.id)
          }
        }
      }
      const battle = BOSS_TITLES[state.day] ?? BOSS_TITLES[5]
      log(state, classId, battle.defeatLog, 'boss')
    }
  }
}

function deepClone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

export function loadLocalRoom(name = '本機演示公會'): { code: string; name: string; version: number; state: GuildState } {
  const raw = localStorage.getItem(LOCAL_STATE_KEY)
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { version: number; state: GuildState; name?: string }
      return {
        code: LOCAL_CODE,
        name: parsed.name || localStorage.getItem(LOCAL_NAME_KEY) || name,
        version: parsed.version || 1,
        state: normalize(parsed.state),
      }
    } catch { /* fallthrough */ }
  }
  const state = defaultState()
  seedDemoStudents(state)
  const room = { code: LOCAL_CODE, name, version: 1, state }
  persistLocalRoom(room)
  return room
}

export function persistLocalRoom(room: { version: number; state: GuildState; name: string }) {
  localStorage.setItem(LOCAL_MODE_KEY, '1')
  localStorage.setItem(LOCAL_NAME_KEY, room.name)
  localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify({ version: room.version, state: room.state, name: room.name }))
}

export function clearLocalRoom() {
  localStorage.removeItem(LOCAL_MODE_KEY)
  localStorage.removeItem(LOCAL_STATE_KEY)
  localStorage.removeItem(LOCAL_NAME_KEY)
}

type Mutator = (state: GuildState) => void

function mutateLocal(fn: Mutator): { version: number; state: GuildState; name: string } {
  const room = loadLocalRoom()
  const state = deepClone(room.state)
  fn(state)
  const next = { code: LOCAL_CODE, name: room.name, version: room.version + 1, state: normalize(state) }
  persistLocalRoom(next)
  return { version: next.version, state: next.state, name: next.name }
}

export const localGuild = {
  create(name: string) {
    clearLocalRoom()
    const state = defaultState()
    seedDemoStudents(state)
    const room = { code: LOCAL_CODE, name: name.trim() || '本機演示公會', version: 1, state }
    persistLocalRoom(room)
    return room
  },
  join() {
    return loadLocalRoom()
  },
  award(classId: string, studentIds: string[], delta: number, reason: string) {
    return mutateLocal(s => { awardExp(s, classId, studentIds, delta, reason) })
  },
  addStudents(classId: string, names: string[]) {
    return mutateLocal(s => {
      const list: Student[] = names.map(n => ({
        id: uid(), name: n.trim(), exp: 0, look: randomLook(), unlocked: [...STARTER_ITEMS], equipped: {}, createdAt: Date.now(),
      }))
      s.students[classId] = [...(s.students[classId] ?? []), ...list]
      log(s, classId, `${list.length} 位小蚵人勇者加入冒險！`, 'system')
    })
  },
  removeStudent(classId: string, studentId: string) {
    return mutateLocal(s => {
      s.students[classId] = (s.students[classId] ?? []).filter(st => st.id !== studentId)
    })
  },
  renameStudent(classId: string, studentId: string, name: string) {
    return mutateLocal(s => {
      const st = (s.students[classId] ?? []).find(x => x.id === studentId)
      if (st) st.name = name.trim()
    })
  },
  setLook(classId: string, studentId: string, look: DollLook) {
    return mutateLocal(s => {
      const st = (s.students[classId] ?? []).find(x => x.id === studentId)
      if (st) st.look = look
    })
  },
  equip(classId: string, studentId: string, slot: Slot, itemId: string | null) {
    return mutateLocal(s => {
      const st = (s.students[classId] ?? []).find(x => x.id === studentId)
      if (!st) return
      if (itemId === null) delete st.equipped[slot]
      else if (st.unlocked.includes(itemId)) st.equipped[slot] = itemId
    })
  },
  unlockItem(classId: string, studentIds: string[], itemId: string) {
    return mutateLocal(s => {
      const item = itemById(itemId)
      if (!item) return
      for (const st of s.students[classId] ?? []) {
        if (studentIds.includes(st.id) && !st.unlocked.includes(itemId)) st.unlocked.push(itemId)
      }
      log(s, classId, `🎁 獲得戰利品【${item.name}】！到「裝備」頁穿上它吧。`, 'loot')
    })
  },
  addQuest(classId: string, title: string, desc: string, reward: number, opts?: { titleEn?: string; loot?: string; npcId?: string }) {
    return mutateLocal(s => {
      s.quests.push({
        id: uid(), classId, title, titleEn: opts?.titleEn,
        desc, reward, loot: opts?.loot, npcId: opts?.npcId, done: false, createdAt: Date.now(),
      })
    })
  },
  completeQuest(questId: string) {
    return mutateLocal(s => {
      const quest = s.quests.find(q => q.id === questId)
      if (!quest || quest.done) return
      quest.done = true
      const npc = quest.npcId ? npcById(quest.npcId) : null
      log(s, quest.classId, `📜 全隊完成任務【${quest.title}】${npc ? `（${npc.name}）` : ''}，每人獲得 ${quest.reward} EXP！`, 'quest')
      const ids = (s.students[quest.classId] ?? []).map(st => st.id)
      if (ids.length) awardExp(s, quest.classId, ids, quest.reward, `任務：${quest.title}`)
      if (quest.loot) {
        const item = itemById(quest.loot)
        if (item) {
          for (const st of s.students[quest.classId] ?? []) {
            if (!st.unlocked.includes(item.id)) st.unlocked.push(item.id)
          }
          log(s, quest.classId, `🎁 戰利品【${item.name}】已放入全隊背包！`, 'loot')
        }
      }
    })
  },
  removeQuest(questId: string) {
    return mutateLocal(s => {
      s.quests = s.quests.filter(q => q.id !== questId)
    })
  },
  addClass(name: string, subtitle: string, iconJobId: string) {
    return mutateLocal(s => {
      const id = uid()
      const color = CLASS_COLORS[s.classes.length % CLASS_COLORS.length]
      const cls: ClassRoom = { id, name, subtitle, iconJobId, color }
      s.classes.push(cls)
      s.students[id] = []
      log(s, id, `新隊伍「${name}」加入公會！`, 'system')
    })
  },
  renameClass(classId: string, name: string, subtitle: string) {
    return mutateLocal(s => {
      const c = s.classes.find(x => x.id === classId)
      if (c) { c.name = name; c.subtitle = subtitle }
    })
  },
  removeClass(classId: string) {
    return mutateLocal(s => {
      s.classes = s.classes.filter(c => c.id !== classId)
      delete s.students[classId]
      s.quests = s.quests.filter(q => q.classId !== classId)
    })
  },
  setDay(day: number) {
    return mutateLocal(s => {
      if (s.day !== day) {
        s.day = day
        s.boss = newBossForDay(day)
        const battle = BOSS_TITLES[day] ?? BOSS_TITLES[5]
        log(s, s.classes[0]?.id ?? '', `🗺️ 冒險進入 DAY ${day}！【${battle.title}】開始——御廚 HP ${bossHpForDay(day)}！`, 'system')
      }
    })
  },
  importState(incomingRaw: GuildState) {
    return mutateLocal(s => {
      const incoming = normalize(deepClone(incomingRaw))
      if (incoming?.classes && incoming?.students) {
        s.classes = incoming.classes
        s.students = incoming.students
        s.quests = incoming.quests ?? []
        s.logs = incoming.logs ?? []
        s.levelEvents = incoming.levelEvents ?? []
        s.boss = incoming.boss
        s.day = incoming.day
        s.kitchen = incoming.kitchen ?? emptyKitchenState()
      }
    })
  },
  resetRoom() {
    return mutateLocal(s => {
      const fresh = defaultState()
      seedDemoStudents(fresh)
      s.classes = fresh.classes
      s.students = fresh.students
      s.quests = fresh.quests
      s.logs = fresh.logs
      s.levelEvents = []
      s.boss = fresh.boss
      s.day = 1
      s.kitchen = emptyKitchenState()
    })
  },

  /** 教師抽卡開新一題（清空猜測） */
  marketDraw(ingredientId: string) {
    return mutateLocal(s => {
      if (!s.kitchen) s.kitchen = emptyKitchenState()
      s.kitchen.market = {
        ingredientId,
        revealed: false,
        guesses: [],
        scored: false,
        updatedAt: Date.now(),
      }
      const ing = ingredientById(ingredientId)
      log(s, s.classes[0]?.id ?? '', `🛒 市集出題：【${ing?.zh ?? ingredientId}】${ing?.en ?? ''}——學生開始猜價！`, 'system')
    })
  },

  /** 學生送出／更新猜測（每位學生一票，後蓋前） */
  marketGuess(studentId: string, studentName: string, classId: string, price: number) {
    return mutateLocal(s => {
      if (!s.kitchen) s.kitchen = emptyKitchenState()
      const m = s.kitchen.market
      if (!m.ingredientId || m.revealed) return
      const g = { studentId, studentName, classId, price, ts: Date.now() }
      const idx = m.guesses.findIndex(x => x.studentId === studentId)
      if (idx >= 0) m.guesses[idx] = g
      else m.guesses.push(g)
      m.updatedAt = Date.now()
    })
  },

  /**
   * 教師揭曉：寫入答案、依接近度給分
   * prices 來自教師端價目（可覆寫預設）
   */
  marketReveal(answerPrice: number) {
    return mutateLocal(s => {
      if (!s.kitchen) s.kitchen = emptyKitchenState()
      const m = s.kitchen.market
      if (!m.ingredientId || m.scored) return
      m.revealed = true
      m.answerPrice = answerPrice
      m.updatedAt = Date.now()
      const scores = scoreMarketGuesses(answerPrice, m.guesses)
      const byClass = new Map<string, string[]>()
      for (const g of m.guesses) {
        if (!scores[g.studentId]) continue
        const arr = byClass.get(g.classId) ?? []
        if (!arr.includes(g.studentId)) arr.push(g.studentId)
        byClass.set(g.classId, arr)
      }
      // 依每位學生不同 delta：分批 award（同 delta 合併）
      const byDelta = new Map<number, { classId: string; ids: string[] }[]>()
      for (const g of m.guesses) {
        const delta = scores[g.studentId]
        if (!delta) continue
        const bucket = byDelta.get(delta) ?? []
        let row = bucket.find(b => b.classId === g.classId)
        if (!row) { row = { classId: g.classId, ids: [] }; bucket.push(row) }
        if (!row.ids.includes(g.studentId)) row.ids.push(g.studentId)
        byDelta.set(delta, bucket)
      }
      const ing = ingredientById(m.ingredientId)
      for (const [delta, groups] of byDelta) {
        for (const g of groups) {
          awardExp(s, g.classId, g.ids, delta, `市集猜價【${ing?.zh ?? ''}】接近度獎勵`)
        }
      }
      m.scored = true
      log(s, s.classes[0]?.id ?? '', `💰 揭曉：${ing?.zh ?? ''} = ${answerPrice} 元！已依接近度發放 EXP（${Object.keys(scores).length} 人）`, 'gain')
    })
  },

  marketClear() {
    return mutateLocal(s => {
      if (!s.kitchen) s.kitchen = emptyKitchenState()
      s.kitchen.market = emptyMarketRound()
    })
  },

  /** 辦桌：更新某隊／某學生進度 */
  banquetUpsert(progress: {
    classId: string
    className: string
    studentId?: string
    studentName?: string
    dishId: string | null
    pot: string[]
    cooked: string[]
    pending: string | null
  }) {
    return mutateLocal(s => {
      if (!s.kitchen) s.kitchen = emptyKitchenState()
      if (!s.kitchen.banquet) s.kitchen.banquet = emptyBanquetState()
      const key = banquetKey(progress.classId, progress.studentId)
      s.kitchen.banquet.teams[key] = {
        classId: progress.classId,
        className: progress.className,
        studentId: progress.studentId,
        studentName: progress.studentName,
        dishId: progress.dishId,
        pot: progress.pot,
        cooked: progress.cooked,
        pending: progress.pending,
        updatedAt: Date.now(),
      }
      s.kitchen.banquet.updatedAt = Date.now()
    })
  },

  /** 教師確認某隊上菜 */
  banquetConfirm(key: string, dishId: string) {
    return mutateLocal(s => {
      if (!s.kitchen?.banquet?.teams[key]) return
      const t = s.kitchen.banquet.teams[key]
      if (!t.cooked.includes(dishId)) t.cooked = [...t.cooked, dishId]
      if (t.pending === dishId) t.pending = null
      if (t.dishId === dishId) {
        t.dishId = null
        t.pot = []
      }
      t.updatedAt = Date.now()
      s.kitchen.banquet.updatedAt = Date.now()
      log(s, t.classId, `🍽️ 辦桌確認上桌：${t.className}${t.studentName ? `（${t.studentName}）` : ''} 完成一道菜`, 'quest')
    })
  },

  banquetReject(key: string) {
    return mutateLocal(s => {
      if (!s.kitchen?.banquet?.teams[key]) return
      const t = s.kitchen.banquet.teams[key]
      t.pending = null
      t.dishId = null
      t.pot = []
      t.updatedAt = Date.now()
      s.kitchen.banquet.updatedAt = Date.now()
    })
  },

  banquetResetAll() {
    return mutateLocal(s => {
      if (!s.kitchen) s.kitchen = emptyKitchenState()
      s.kitchen.banquet = emptyBanquetState()
      log(s, s.classes[0]?.id ?? '', '🔄 辦桌進度已重置', 'system')
    })
  },
}
