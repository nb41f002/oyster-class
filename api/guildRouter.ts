import { z } from "zod";
import { eq } from "drizzle-orm";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { rooms } from "@db/schema";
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
} from "@contracts/guild";

const MAX_LOGS = 300;
const MAX_LEVEL_EVENTS = 60;
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function defaultState(): GuildState {
  const c1 = uid();
  const c2 = uid();
  return {
    classes: [
      { id: c1, name: "竹筍勇者團", subtitle: "高年級", iconJobId: "team-bamboo", color: "#7a9e4e" },
      { id: c2, name: "鮮蚵勇者團", subtitle: "中低年級", iconJobId: "team-oyster", color: "#d4a437" },
    ],
    students: { [c1]: [], [c2]: [] },
    quests: [],
    logs: [
      { id: uid(), ts: Date.now(), classId: c1, text: "公會大門已開啟，歡迎各位小勇者前來冒險！", kind: "system" },
      { id: uid(), ts: Date.now(), classId: c1, text: "⚔️ 金湯匙御廚霸佔了傳說食譜！全公會一起賺取 EXP 就能削弱他——討伐開始！", kind: "boss" },
    ],
    levelEvents: [],
    boss: newBossForDay(1),
    day: 1,
    kitchen: emptyKitchenState(),
  };
}

/** 舊存檔正規化：補上 look / boss / day / kitchen 等新欄位，並遷移舊外觀 */
function normalize(s: GuildState): GuildState {
  if (typeof s.day !== "number") s.day = 1;
  if (!s.boss || typeof s.boss.hp !== "number") s.boss = newBossForDay(s.day);
  if (!s.levelEvents) s.levelEvents = [];
  if (!s.kitchen) s.kitchen = emptyKitchenState();
  if (!s.kitchen.market) s.kitchen.market = emptyMarketRound();
  if (!Array.isArray(s.kitchen.market.guesses)) s.kitchen.market.guesses = [];
  if (!s.kitchen.banquet) s.kitchen.banquet = emptyBanquetState();
  if (!s.kitchen.banquet.teams) s.kitchen.banquet.teams = {};
  for (const list of Object.values(s.students ?? {})) {
    for (const st of list) {
      st.look = migrateLook(st.look ?? randomLook());
      if (!st.unlocked) st.unlocked = [];
      if (!st.equipped) st.equipped = {};
    }
  }
  return s;
}

function makeCode() {
  let s = "";
  for (let i = 0; i < 6; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}

function log(state: GuildState, classId: string, text: string, kind: LogKind) {
  state.logs = [{ id: uid(), ts: Date.now(), classId, text, kind }, ...state.logs].slice(0, MAX_LOGS);
}

async function loadRoom(code: string) {
  const db = getDb();
  const room = await db.query.rooms.findFirst({ where: eq(rooms.code, code.toUpperCase()) });
  if (!room) throw new Error("找不到這個公會代碼，請確認是否輸入正確");
  return room;
}

async function saveRoom(id: number, state: GuildState, version: number) {
  await getDb().update(rooms).set({ state: JSON.stringify(state), version, updatedAt: new Date() }).where(eq(rooms.id, id));
}

async function mutate<T>(code: string, fn: (state: GuildState) => T | void): Promise<{ version: number; state: GuildState; result?: T }> {
  const room = await loadRoom(code);
  const state = normalize(JSON.parse(room.state) as GuildState);
  const result = fn(state);
  const version = room.version + 1;
  await saveRoom(room.id, state, version);
  return { version, state, result: result as T };
}

function awardExp(state: GuildState, classId: string, studentIds: string[], delta: number, reason: string) {
  const ups: LevelEvent[] = [];
  const list = state.students[classId] ?? [];
  for (const st of list) {
    if (!studentIds.includes(st.id)) continue;
    const oldLv = getLevel(st.exp);
    st.exp = Math.max(0, st.exp + delta);
    const newLv = getLevel(st.exp);
    log(
      state,
      classId,
      delta >= 0
        ? `「${st.name}」${reason ? `因【${reason}】` : ""}獲得 ${delta} EXP！`
        : `「${st.name}」${reason ? `因【${reason}】` : ""}失去 ${-delta} EXP……`,
      delta >= 0 ? "gain" : "loss",
    );
    if (newLv.lv > oldLv.lv) {
      const ev: LevelEvent = { id: uid(), studentId: st.id, studentName: st.name, newLevel: newLv.lv, newTitle: newLv.title, ts: Date.now() };
      ups.push(ev);
      log(state, classId, `🎉「${st.name}」升上 Lv.${newLv.lv}，晉升為【${newLv.title}】！`, "level");
    }
  }
  if (ups.length) state.levelEvents = [...ups, ...state.levelEvents].slice(0, MAX_LEVEL_EVENTS);
  // 正向 EXP 削弱御廚（每日一場，D5 最終戰才解鎖金湯匙）
  if (delta > 0 && studentIds.length && !state.boss.defeated) {
    state.boss.hp = Math.max(0, state.boss.hp - delta * studentIds.length);
    if (state.boss.hp === 0) {
      state.boss.defeated = true;
      state.boss.defeatedAt = Date.now();
      if (state.day >= 5) {
        const spoon = itemById("golden-spoon");
        for (const stList of Object.values(state.students)) {
          for (const st of stList) {
            if (spoon && !st.unlocked.includes(spoon.id)) st.unlocked.push(spoon.id);
          }
        }
      }
      const battle = BOSS_TITLES[state.day] ?? BOSS_TITLES[5];
      log(state, classId, battle.defeatLog, "boss");
    }
  }
  return ups;
}

const codeInput = z.object({ code: z.string().min(4).max(12) });

const lookInput = z.object({
  skin: z.string(), shell: z.string(), eyes: z.string(), mouth: z.string(), blush: z.string(),
});

export const guildRouter = createRouter({
  create: publicQuery
    .input(z.object({ name: z.string().min(1).max(60) }))
    .mutation(async ({ input }) => {
      const db = getDb();
      for (let i = 0; i < 8; i++) {
        const code = makeCode();
        const exists = await db.query.rooms.findFirst({ where: eq(rooms.code, code) });
        if (exists) continue;
        const state = defaultState();
        await db.insert(rooms).values({ code, name: input.name, state: JSON.stringify(state), version: 1 });
        return { code, version: 1, state, name: input.name };
      }
      throw new Error("建立公會失敗，請再試一次");
    }),

  join: publicQuery.input(codeInput).query(async ({ input }) => {
    const room = await loadRoom(input.code);
    return { code: room.code, name: room.name, version: room.version, state: normalize(JSON.parse(room.state) as GuildState) };
  }),

  sync: publicQuery
    .input(z.object({ code: z.string(), version: z.number() }))
    .query(async ({ input }) => {
      const room = await loadRoom(input.code);
      if (room.version === input.version) return { version: room.version, name: room.name, state: null };
      return { version: room.version, name: room.name, state: normalize(JSON.parse(room.state) as GuildState) };
    }),

  award: publicQuery
    .input(codeInput.extend({ classId: z.string(), studentIds: z.array(z.string()).min(1), delta: z.number().int().min(-500).max(500), reason: z.string().max(80) }))
    .mutation(({ input }) => mutate(input.code, (s) => { awardExp(s, input.classId, input.studentIds, input.delta, input.reason); })),

  addStudents: publicQuery
    .input(codeInput.extend({ classId: z.string(), names: z.array(z.string().min(1).max(30)).min(1).max(60) }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        const list: Student[] = input.names.map((n) => ({
          id: uid(), name: n.trim(), exp: 0, look: randomLook(), unlocked: [...STARTER_ITEMS], equipped: {}, createdAt: Date.now(),
        }));
        s.students[input.classId] = [...(s.students[input.classId] ?? []), ...list];
        log(s, input.classId, `${list.length} 位小蚵人勇者加入冒險！`, "system");
      }),
    ),

  removeStudent: publicQuery
    .input(codeInput.extend({ classId: z.string(), studentId: z.string() }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        s.students[input.classId] = (s.students[input.classId] ?? []).filter((st) => st.id !== input.studentId);
      }),
    ),

  renameStudent: publicQuery
    .input(codeInput.extend({ classId: z.string(), studentId: z.string(), name: z.string().min(1).max(30) }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        const st = (s.students[input.classId] ?? []).find((x) => x.id === input.studentId);
        if (st) st.name = input.name.trim();
      }),
    ),

  setLook: publicQuery
    .input(codeInput.extend({ classId: z.string(), studentId: z.string(), look: lookInput }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        const st = (s.students[input.classId] ?? []).find((x) => x.id === input.studentId);
        if (st) st.look = input.look as DollLook;
      }),
    ),

  equip: publicQuery
    .input(codeInput.extend({ classId: z.string(), studentId: z.string(), slot: z.enum(["head", "handL", "handR", "back"]), itemId: z.string().nullable() }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        const st = (s.students[input.classId] ?? []).find((x) => x.id === input.studentId);
        if (!st) return;
        if (input.itemId === null) delete st.equipped[input.slot as Slot];
        else if (st.unlocked.includes(input.itemId)) st.equipped[input.slot as Slot] = input.itemId;
      }),
    ),

  unlockItem: publicQuery
    .input(codeInput.extend({ classId: z.string(), studentIds: z.array(z.string()).min(1), itemId: z.string() }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        const item = itemById(input.itemId);
        if (!item) return;
        for (const st of s.students[input.classId] ?? []) {
          if (input.studentIds.includes(st.id) && !st.unlocked.includes(input.itemId)) st.unlocked.push(input.itemId);
        }
        log(s, input.classId, `🎁 獲得戰利品【${item.name}】！到「裝備」頁穿上它吧。`, "loot");
      }),
    ),

  addQuest: publicQuery
    .input(codeInput.extend({
      classId: z.string(), title: z.string().min(1).max(80), titleEn: z.string().max(80).optional(),
      desc: z.string().max(300), reward: z.number().int().min(1).max(500),
      loot: z.string().optional(), npcId: z.string().optional(),
    }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        s.quests.push({
          id: uid(), classId: input.classId, title: input.title, titleEn: input.titleEn,
          desc: input.desc, reward: input.reward, loot: input.loot, npcId: input.npcId, done: false, createdAt: Date.now(),
        });
      }),
    ),

  completeQuest: publicQuery
    .input(codeInput.extend({ questId: z.string() }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        const quest = s.quests.find((q) => q.id === input.questId);
        if (!quest || quest.done) return;
        quest.done = true;
        const npc = quest.npcId ? npcById(quest.npcId) : null;
        log(s, quest.classId, `📜 全隊完成任務【${quest.title}】${npc ? `（${npc.name}）` : ""}，每人獲得 ${quest.reward} EXP！`, "quest");
        const ids = (s.students[quest.classId] ?? []).map((st) => st.id);
        if (ids.length) awardExp(s, quest.classId, ids, quest.reward, `任務：${quest.title}`);
        if (quest.loot) {
          const item = itemById(quest.loot);
          if (item) {
            for (const st of s.students[quest.classId] ?? []) {
              if (!st.unlocked.includes(item.id)) st.unlocked.push(item.id);
            }
            log(s, quest.classId, `🎁 戰利品【${item.name}】已放入全隊背包！`, "loot");
          }
        }
      }),
    ),

  removeQuest: publicQuery
    .input(codeInput.extend({ questId: z.string() }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        s.quests = s.quests.filter((q) => q.id !== input.questId);
      }),
    ),

  addClass: publicQuery
    .input(codeInput.extend({ name: z.string().min(1).max(40), subtitle: z.string().max(40), iconJobId: z.string() }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        const id = uid();
        const color = CLASS_COLORS[s.classes.length % CLASS_COLORS.length];
        const cls: ClassRoom = { id, name: input.name, subtitle: input.subtitle, iconJobId: input.iconJobId, color };
        s.classes.push(cls);
        s.students[id] = [];
        log(s, id, `新隊伍「${input.name}」加入公會！`, "system");
      }),
    ),

  renameClass: publicQuery
    .input(codeInput.extend({ classId: z.string(), name: z.string().min(1).max(40), subtitle: z.string().max(40) }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        const c = s.classes.find((x) => x.id === input.classId);
        if (c) { c.name = input.name; c.subtitle = input.subtitle; }
      }),
    ),

  removeClass: publicQuery
    .input(codeInput.extend({ classId: z.string() }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        s.classes = s.classes.filter((c) => c.id !== input.classId);
        delete s.students[input.classId];
        s.quests = s.quests.filter((q) => q.classId !== input.classId);
      }),
    ),

  setDay: publicQuery
    .input(codeInput.extend({ day: z.number().int().min(1).max(5) }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        if (s.day !== input.day) {
          s.day = input.day;
          // 每日一場 BOSS 戰：換日即重置御廚血量
          s.boss = newBossForDay(input.day);
          const battle = BOSS_TITLES[input.day] ?? BOSS_TITLES[5];
          log(s, s.classes[0]?.id ?? "", `🗺️ 冒險進入 DAY ${input.day}！【${battle.title}】開始——御廚 HP ${bossHpForDay(input.day)}！`, "system");
        }
      }),
    ),

  importState: publicQuery
    .input(codeInput.extend({ state: z.any() }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        const incoming = normalize(input.state as GuildState);
        if (incoming?.classes && incoming?.students) {
          s.classes = incoming.classes;
          s.students = incoming.students;
          s.quests = incoming.quests ?? [];
          s.logs = incoming.logs ?? [];
          s.levelEvents = incoming.levelEvents ?? [];
          s.boss = incoming.boss;
          s.day = incoming.day;
          s.kitchen = incoming.kitchen ?? emptyKitchenState();
        }
      }),
    ),

  resetRoom: publicQuery.input(codeInput).mutation(({ input }) =>
    mutate(input.code, (s) => {
      const fresh = defaultState();
      s.classes = fresh.classes;
      s.students = fresh.students;
      s.quests = fresh.quests;
      s.logs = fresh.logs;
      s.levelEvents = [];
      s.boss = fresh.boss;
      s.day = 1;
      s.kitchen = emptyKitchenState();
    }),
  ),

  marketDraw: publicQuery
    .input(codeInput.extend({ ingredientId: z.string() }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        if (!s.kitchen) s.kitchen = emptyKitchenState();
        s.kitchen.market = {
          ingredientId: input.ingredientId,
          revealed: false,
          guesses: [],
          scored: false,
          updatedAt: Date.now(),
        };
        const ing = ingredientById(input.ingredientId);
        log(s, s.classes[0]?.id ?? "", `🛒 市集出題：【${ing?.zh ?? input.ingredientId}】——學生開始猜價！`, "system");
      }),
    ),

  marketGuess: publicQuery
    .input(codeInput.extend({
      studentId: z.string(),
      studentName: z.string().min(1).max(30),
      classId: z.string(),
      price: z.number().int().min(1).max(999),
    }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        if (!s.kitchen) s.kitchen = emptyKitchenState();
        const m = s.kitchen.market;
        if (!m.ingredientId || m.revealed) return;
        const g = {
          studentId: input.studentId,
          studentName: input.studentName.trim(),
          classId: input.classId,
          price: input.price,
          ts: Date.now(),
        };
        const idx = m.guesses.findIndex((x) => x.studentId === input.studentId);
        if (idx >= 0) m.guesses[idx] = g;
        else m.guesses.push(g);
        m.updatedAt = Date.now();
      }),
    ),

  marketReveal: publicQuery
    .input(codeInput.extend({ answerPrice: z.number().int().min(1).max(999) }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        if (!s.kitchen) s.kitchen = emptyKitchenState();
        const m = s.kitchen.market;
        if (!m.ingredientId || m.scored) return;
        m.revealed = true;
        m.answerPrice = input.answerPrice;
        m.updatedAt = Date.now();
        const scores = scoreMarketGuesses(input.answerPrice, m.guesses);
        const byDelta = new Map<number, { classId: string; ids: string[] }[]>();
        for (const g of m.guesses) {
          const delta = scores[g.studentId];
          if (!delta) continue;
          const bucket = byDelta.get(delta) ?? [];
          let row = bucket.find((b) => b.classId === g.classId);
          if (!row) {
            row = { classId: g.classId, ids: [] };
            bucket.push(row);
          }
          if (!row.ids.includes(g.studentId)) row.ids.push(g.studentId);
          byDelta.set(delta, bucket);
        }
        const ing = ingredientById(m.ingredientId);
        for (const [delta, groups] of byDelta) {
          for (const g of groups) {
            awardExp(s, g.classId, g.ids, delta, `市集猜價【${ing?.zh ?? ""}】接近度獎勵`);
          }
        }
        m.scored = true;
        log(
          s,
          s.classes[0]?.id ?? "",
          `💰 揭曉：${ing?.zh ?? ""} = ${input.answerPrice} 元！已依接近度發放 EXP（${Object.keys(scores).length} 人）`,
          "gain",
        );
      }),
    ),

  marketClear: publicQuery.input(codeInput).mutation(({ input }) =>
    mutate(input.code, (s) => {
      if (!s.kitchen) s.kitchen = emptyKitchenState();
      s.kitchen.market = emptyMarketRound();
    }),
  ),

  banquetUpsert: publicQuery
    .input(codeInput.extend({
      classId: z.string(),
      className: z.string(),
      studentId: z.string().optional(),
      studentName: z.string().optional(),
      dishId: z.string().nullable(),
      pot: z.array(z.string()),
      cooked: z.array(z.string()),
      pending: z.string().nullable(),
    }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        if (!s.kitchen) s.kitchen = emptyKitchenState();
        if (!s.kitchen.banquet) s.kitchen.banquet = emptyBanquetState();
        const key = banquetKey(input.classId, input.studentId);
        s.kitchen.banquet.teams[key] = {
          classId: input.classId,
          className: input.className,
          studentId: input.studentId,
          studentName: input.studentName,
          dishId: input.dishId,
          pot: input.pot,
          cooked: input.cooked,
          pending: input.pending,
          updatedAt: Date.now(),
        };
        s.kitchen.banquet.updatedAt = Date.now();
      }),
    ),

  banquetConfirm: publicQuery
    .input(codeInput.extend({ key: z.string(), dishId: z.string() }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        if (!s.kitchen?.banquet?.teams[input.key]) return;
        const t = s.kitchen.banquet.teams[input.key];
        if (!t.cooked.includes(input.dishId)) t.cooked = [...t.cooked, input.dishId];
        if (t.pending === input.dishId) t.pending = null;
        if (t.dishId === input.dishId) {
          t.dishId = null;
          t.pot = [];
        }
        t.updatedAt = Date.now();
        s.kitchen.banquet.updatedAt = Date.now();
        log(s, t.classId, `🍽️ 辦桌確認上桌：${t.className}${t.studentName ? `（${t.studentName}）` : ""} 完成一道菜`, "quest");
      }),
    ),

  banquetReject: publicQuery
    .input(codeInput.extend({ key: z.string() }))
    .mutation(({ input }) =>
      mutate(input.code, (s) => {
        if (!s.kitchen?.banquet?.teams[input.key]) return;
        const t = s.kitchen.banquet.teams[input.key];
        t.pending = null;
        t.dishId = null;
        t.pot = [];
        t.updatedAt = Date.now();
        s.kitchen.banquet.updatedAt = Date.now();
      }),
    ),

  banquetResetAll: publicQuery.input(codeInput).mutation(({ input }) =>
    mutate(input.code, (s) => {
      if (!s.kitchen) s.kitchen = emptyKitchenState();
      s.kitchen.banquet = emptyBanquetState();
      log(s, s.classes[0]?.id ?? "", "🔄 辦桌進度已重置", "system");
    }),
  ),
});
