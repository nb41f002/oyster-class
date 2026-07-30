// 共享型別與遊戲資料（前端與後端共用）

export interface ClassRoom {
  id: string
  name: string
  subtitle: string
  iconJobId: string
  color: string
}

export type Slot = 'head' | 'handL' | 'handR' | 'back'

// ---------------- 紙娃娃外觀 ----------------

export interface DollLook {
  skin: string    // SKINS id（只換臉部皮膚）
  shell: string   // SHELL_COLORS id（蚵殼顏色）
  eyes: string    // EYES id
  mouth: string   // MOUTHS id
  blush: string   // BLUSH id
}

export interface ColorOption { id: string; name: string; hex: string }

/** 膚色（只作用在臉部皮膚，不是整體濾鏡） */
export const SKINS: ColorOption[] = [
  { id: 'none', name: '原味白', hex: '#f8f4ea' },
  { id: 'peach', name: '蜜桃粉', hex: '#FFD9C8' },
  { id: 'sunny', name: '暖陽黃', hex: '#FFE9B8' },
  { id: 'wheat', name: '小麥棕', hex: '#E8C49A' },
  { id: 'mint', name: '薄荷綠', hex: '#CDEED8' },
  { id: 'sky', name: '天空藍', hex: '#C8E4F5' },
]

/** 蚵殼顏色（頭上那圈殼） */
export const SHELL_COLORS: ColorOption[] = [
  { id: 'none', name: '原味米', hex: '#efe6d0' },
  { id: 'sakura', name: '櫻花粉殼', hex: '#FFC9D6' },
  { id: 'ocean', name: '海風藍殼', hex: '#B8DCF0' },
  { id: 'matcha', name: '抹茶綠殼', hex: '#C9E0B0' },
  { id: 'caramel', name: '焦糖殼', hex: '#E0B27A' },
  { id: 'amethyst', name: '紫水晶殼', hex: '#D5C2E8' },
]

/** 底圖變體路徑（由影像管線預先合成） */
export const baseImgFor = (look?: Pick<DollLook, 'skin' | 'shell'> | null): string =>
  `/doll/base-${look?.skin ?? 'none'}-${look?.shell ?? 'none'}.webp`

export interface FaceOption { id: string; name: string }

export const EYES: FaceOption[] = [
  { id: 'round', name: '圓圓眼' },
  { id: 'sparkle', name: '閃亮星眼' },
  { id: 'happy', name: '瞇瞇笑眼' },
  { id: 'dot', name: '豆豆眼' },
  { id: 'determined', name: '認真眼' },
  { id: 'heart', name: '愛心眼' },
]

export const MOUTHS: FaceOption[] = [
  { id: 'smile', name: '微笑' },
  { id: 'open', name: '開口笑' },
  { id: 'cat', name: '貓嘴' },
  { id: 'wow', name: '驚訝嘴' },
  { id: 'grin', name: '露齒笑' },
  { id: 'smug', name: '得意笑' },
]

export const BLUSHES: FaceOption[] = [
  { id: 'none', name: '無腮紅' },
  { id: 'pink', name: '粉紅腮紅' },
  { id: 'orange', name: '橘色腮紅' },
]

export function randomLook(): DollLook {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]
  return {
    skin: Math.random() < 0.4 ? 'none' : pick(SKINS).id,
    shell: Math.random() < 0.35 ? 'none' : pick(SHELL_COLORS).id,
    eyes: pick(EYES).id,
    mouth: pick(MOUTHS).id,
    blush: Math.random() < 0.35 ? 'none' : pick(['pink', 'orange']),
  }
}

/** 舊存檔外觀遷移（color/hair → skin/shell） */
export function migrateLook(raw: any): DollLook {
  if (raw && typeof raw.skin === 'string' && typeof raw.shell === 'string') return raw as DollLook
  const oldTint = typeof raw?.color === 'string' ? raw.color : 'none'
  const skinMap: Record<string, string> = { sakura: 'peach', caramel: 'wheat', mint: 'mint', sky: 'sky', lavender: 'amethyst' }
  const migrated = skinMap[oldTint]
  return {
    skin: migrated && migrated !== 'amethyst' ? migrated : 'none',
    shell: migrated === 'amethyst' ? 'amethyst' : 'none',
    eyes: typeof raw?.eyes === 'string' ? raw.eyes : 'round',
    mouth: typeof raw?.mouth === 'string' ? raw.mouth : 'smile',
    blush: typeof raw?.blush === 'string' ? raw.blush : 'none',
  }
}

// ---------------- 學生 / 隊伍 / 任務 / 日誌 ----------------

export interface Student {
  id: string
  name: string
  exp: number
  look: DollLook
  unlocked: string[] // 已解鎖的神器 item id
  equipped: Partial<Record<Slot, string>>
  createdAt: number
}

export interface Quest {
  id: string
  classId: string
  title: string
  titleEn?: string
  desc: string
  reward: number
  loot?: string
  npcId?: string
  done: boolean
  createdAt: number
}

export type LogKind = 'gain' | 'loss' | 'level' | 'quest' | 'loot' | 'boss' | 'system'

export interface LogEntry {
  id: string
  ts: number
  classId: string
  text: string
  kind: LogKind
}

export interface LevelEvent {
  id: string
  studentId: string
  studentName: string
  newLevel: number
  newTitle: string
  ts: number
}

export interface BossState {
  hp: number
  maxHp: number
  defeated: boolean
  defeatedAt?: number
}

/** 市集猜價：學生送出的猜測（同步到房間狀態） */
export interface MarketGuess {
  studentId: string
  studentName: string
  classId: string
  price: number
  ts: number
}

/**
 * 中央廚房·市集回合狀態（全房間同步）
 * 注意：answerPrice 只在 revealed 後寫入，避免學生端偷看
 */
export interface MarketRound {
  ingredientId: string | null
  revealed: boolean
  /** 揭曉後才有值 */
  answerPrice?: number
  guesses: MarketGuess[]
  /** 本回合是否已依接近度發過 EXP */
  scored: boolean
  updatedAt: number
}

/** 辦桌：單一學生／小隊進度（同步到房間） */
export interface BanquetTeamProgress {
  classId: string
  className: string
  /** 學生自己選的名字（可選） */
  studentId?: string
  studentName?: string
  /** 目前正在煮的菜 */
  dishId: string | null
  /** 鍋裡的食材 */
  pot: string[]
  /** 已完成上桌的菜 id */
  cooked: string[]
  /** 待老師確認的菜 id */
  pending: string | null
  updatedAt: number
}

export interface BanquetState {
  /** key = classId 或 studentId（有學生身分時用 studentId） */
  teams: Record<string, BanquetTeamProgress>
  updatedAt: number
}

export interface KitchenState {
  market: MarketRound
  banquet: BanquetState
}

export function emptyMarketRound(): MarketRound {
  return { ingredientId: null, revealed: false, guesses: [], scored: false, updatedAt: Date.now() }
}

export function emptyBanquetState(): BanquetState {
  return { teams: {}, updatedAt: Date.now() }
}

export function emptyKitchenState(): KitchenState {
  return { market: emptyMarketRound(), banquet: emptyBanquetState() }
}

export function banquetKey(classId: string, studentId?: string) {
  return studentId ? `${classId}:${studentId}` : classId
}

/**
 * 依猜價接近度算 EXP：完全命中最高，越近越高；未猜不給
 * 回傳每位 studentId 的 delta
 */
export function scoreMarketGuesses(answer: number, guesses: MarketGuess[]): Record<string, number> {
  if (!guesses.length) return {}
  // 每位學生只取最後一次猜測
  const latest = new Map<string, MarketGuess>()
  for (const g of guesses) latest.set(g.studentId, g)
  const list = [...latest.values()].map(g => ({
    ...g,
    diff: Math.abs(g.price - answer),
    exact: g.price === answer,
  }))
  list.sort((a, b) => a.diff - b.diff || a.ts - b.ts)

  const out: Record<string, number> = {}
  let rank = 0
  let lastDiff = -1
  for (let i = 0; i < list.length; i++) {
    const g = list[i]
    if (g.diff !== lastDiff) {
      rank = i
      lastDiff = g.diff
    }
    // 名次分：1→20, 2→15, 3→10, 其餘 5；完全命中再 +5（上限 25）
    let exp = rank === 0 ? 20 : rank === 1 ? 15 : rank === 2 ? 10 : 5
    if (g.exact) exp = Math.max(exp, 20) + 5
    out[g.studentId] = exp
  }
  return out
}

export interface GuildState {
  classes: ClassRoom[]
  students: Record<string, Student[]>
  quests: Quest[]
  logs: LogEntry[]
  levelEvents: LevelEvent[]
  boss: BossState
  day: number // 目前營隊日 1-5
  /** 中央廚房即時狀態（市集猜價等） */
  kitchen?: KitchenState
}

// ---------------- 等級 ----------------

const TITLES = [
  '新手村學徒', '見習勇者', '冒險者', '熟練冒險者', '精英勇者',
  '公會之星', '傳說英雄', '史詩勇者', '不朽傳說', '神話級勇者',
]
const THRESHOLDS = [0, 80, 200, 360, 560, 800, 1080, 1400, 1760, 2160]

export interface LevelInfo { lv: number; title: string; base: number; next: number }

export function getLevel(exp: number): LevelInfo {
  const e = Math.max(0, exp)
  let lv = 1
  for (let i = 0; i < THRESHOLDS.length; i++) if (e >= THRESHOLDS[i]) lv = i + 1
  if (lv >= 10 && e >= THRESHOLDS[9]) lv = 10 + Math.floor((e - THRESHOLDS[9]) / 400)
  const base = lv <= 10 ? THRESHOLDS[lv - 1] : THRESHOLDS[9] + (lv - 10) * 400
  const next = lv < 10 ? THRESHOLDS[lv] : base + 400
  const title = lv <= 10 ? TITLES[lv - 1] : `神話級勇者 +${lv - 10}`
  return { lv, title, base, next }
}

// ---------------- BOSS：金湯匙御廚 ----------------

/**
 * 每日 BOSS 血量（依龍崗 ClassDojo 實績估算：20 人一學期約 6000 分 →
 * 保西 30 人 × 營隊密集給分，每日約 1000~2000 EXP，再依課程強度遞增）
 */
export const BOSS_HP_BY_DAY: Record<number, number> = { 1: 800, 2: 1100, 3: 1400, 4: 1700, 5: 2000 }

export const bossHpForDay = (day: number): number => BOSS_HP_BY_DAY[day] ?? BOSS_HP_BY_DAY[5]

export const newBossForDay = (day: number): BossState => ({ hp: bossHpForDay(day), maxHp: bossHpForDay(day), defeated: false })

/** 每日 BOSS 戰名與劇情 */
export const BOSS_TITLES: Record<number, { title: string; defeatLog: string }> = {
  1: { title: '御廚的挑釁', defeatLog: '⚔️ 御廚的挑釁被擋下了！「哼……明天再來收拾你們！」' },
  2: { title: '御廚的詭計', defeatLog: '💧 御廚的詭計被識破了！「可惡……水竟然變乾淨了！」' },
  3: { title: '御廚的考驗', defeatLog: '🛒 御廚的市集考驗通過了！「你們竟然真的會買菜……」' },
  4: { title: '御廚的預審', defeatLog: '📖 御廚的預審被突破了！「這些故事……好像有點打動我。」' },
  5: { title: '傳說最終戰', defeatLog: '👑 金湯匙御廚認輸了！「家鄉的味道，才是最頂級的美味。」全公會獲得傳說神器【金湯匙】！' },
}

export interface BossPhase { min: number; text: string }

export const BOSS_PHASES: BossPhase[] = [
  { min: 0.75, text: '「哼！只有昂貴食材才配叫美食……你們說，對嗎？」' },
  { min: 0.5, text: '「可惡……這群小蚵人，比我想的還認真！」' },
  { min: 0.25, text: '「等等！你們的家鄉味……好像真的有點香……」' },
  { min: 0.01, text: '「不可能……我的防線要崩潰了！」' },
  { min: 0, text: '「是我錯了……家鄉的味道，才是最頂級的美味。」' },
]

export function bossPhase(boss: BossState): BossPhase {
  const ratio = boss.maxHp > 0 ? boss.hp / boss.maxHp : 0
  for (const p of BOSS_PHASES) if (ratio >= p.min) return p
  return BOSS_PHASES[BOSS_PHASES.length - 1]
}

// ---------------- 營隊進程 ----------------

export interface CampDay {
  day: number
  title: string
  titleEn: string
  story: string
}

export const CAMP_DAYS: CampDay[] = [
  { day: 1, title: '勇者的誕生', titleEn: "Hero's Awakening", story: '金湯匙御廚霸佔了傳說食譜！公會長召集小蚵人勇者，學會四大口令、立下勇者誓言，做出第一道鳳梨蝦球。' },
  { day: 2, title: '元素的秘密', titleEn: 'Secrets of Elements', story: '御廚把水煮鳳梨蝦球的水弄髒了！勇者們打造濾水器通過元素試煉，解鎖在地食材竹筍與蚵仔。' },
  { day: 3, title: '市集大冒險', titleEn: 'Market Adventure', story: '會買才會做！勇闖家鄉市集，用英文採買食材、點菜大挑戰，為辦桌備齊好料。' },
  { day: 4, title: '說書人特訓', titleEn: 'Storyteller Training', story: '料理的靈魂是故事！特訓肢體魔法、撰寫傳說菜譜、大排演，準備向御廚發起說書大逆襲。' },
  { day: 5, title: '傳說大逆襲', titleEn: "Legend's Counterattack", story: '決戰日！全英文說書辦桌發表，讓金湯匙御廚心服口服，重現小蚵人傳說，迎來傳說的勝利！' },
]

// ---------------- NPC ----------------

export interface Npc {
  id: string
  name: string
  nameEn: string
  title: string
  img: string
  lines: string[]
}

export const NPCS: Npc[] = [
  {
    id: 'guild-master', name: '公會長', nameEn: 'Guild Master', title: '府城傳說的守護者',
    img: '/characters/guild-master.webp',
    lines: ['勇者們，新的挑戰來了！', '守護家鄉味，從這個任務開始。', '公會看好你們！'],
  },
  {
    id: 'oyster-fairy', name: '小蚵人精靈', nameEn: 'Oyster Fairy', title: '家鄉味的守護精靈',
    img: '/characters/oyster-fairy.webp',
    lines: ['嗚……救救我們……', '拜託你們，守護家鄉的味道！', '勇者們加油！'],
  },
  {
    id: 'judge', name: '秩序判官', nameEn: 'Order Judge', title: '公正嚴明的裁判',
    img: '/characters/judge.webp',
    lines: ['規則，是勇者的底線。', '我都看在眼裡——包括你有沒有認真說英文！', '肅靜！判官要出題了。'],
  },
  {
    id: 'merchant', name: '採購專家', nameEn: 'Food Hunter', title: '府城市集的活地圖',
    img: '/characters/merchant.webp',
    lines: ['會買才會做，會說才會賣！', '這批食材，就交給你們挑了。'],
  },
  {
    id: 'chef-heir', name: '總鋪師傳人', nameEn: 'Master Chef', title: '辦桌手藝傳承者',
    img: '/characters/chef-heir.webp',
    lines: ['料理的靈魂，在於把故事說進別人心裡。', '來，讓我看看你們的手藝！'],
  },
  {
    id: 'golden-chef', name: '金湯匙御廚', nameEn: 'Golden Spoon Chef', title: '驕傲的御膳總管',
    img: '/characters/golden-chef.webp',
    lines: ['哼！讓我看看你們有多少能耐！', '只有昂貴食材才配叫美食……你們說，對嗎？', '別以為我會手下留情！'],
  },
]

export const npcById = (id?: string): Npc => NPCS.find(n => n.id === id) ?? NPCS[0]

// ---------------- 神器裝備 ----------------

export interface Item {
  id: string
  name: string
  nameEn: string
  slot: Slot
  img: string
  scale: number
  cx: number
  cy: number
  /** 傾斜角度（度），順時針為正；預設 0 */
  rot?: number
  rarity: 'common' | 'rare' | 'epic' | 'legend'
}

// scale/cx/cy/rot 依紙娃娃預覽實測（各圖透明邊不同，分開校正）
export const ITEMS: Item[] = [
  // 帽子：新版學徒帽/廚神帽去背後的透明 PNG（對位實測）
  { id: 'bandana', name: '學徒廚師帽', nameEn: 'Apprentice Chef Hat', slot: 'head', img: '/doll/item-apprentice-hat.png', scale: 0.3, cx: 0.47, cy: 0.155, rot: 0, rarity: 'common' },
  { id: 'chef-hat', name: '小廚神帽', nameEn: 'Little Chef Hat', slot: 'head', img: '/doll/item-chef-hat.png', scale: 0.31, cx: 0.475, cy: 0.165, rot: 0, rarity: 'epic' },
  { id: 'magic-chopsticks', name: '魔幻筷', nameEn: 'Magic Chopsticks', slot: 'handR', img: '/doll/item-magic-chopsticks.webp', scale: 0.19, cx: 0.72, cy: 0.66, rot: 43.5, rarity: 'rare' },
  { id: 'golden-spoon', name: '金湯匙', nameEn: 'Golden Spoon', slot: 'handR', img: '/doll/item-golden-spoon.webp', scale: 0.31, cx: 0.73, cy: 0.605, rot: 35, rarity: 'legend' },
  { id: 'crystal-bowl', name: '水晶碗', nameEn: 'Crystal Bowl', slot: 'handL', img: '/doll/item-crystal-bowl.webp', scale: 0.22, cx: 0.22, cy: 0.57, rot: -9.5, rarity: 'rare' },
  { id: 'iron-wok', name: '黑鐵鍋', nameEn: 'Iron Wok', slot: 'handL', img: '/doll/item-iron-wok.webp', scale: 0.3, cx: 0.13, cy: 0.725, rot: -3.5, rarity: 'rare' },
  { id: 'recipe', name: '傳說食譜', nameEn: 'Legendary Recipe', slot: 'handL', img: '/doll/item-recipe.webp', scale: 0.18, cx: 0.17, cy: 0.66, rot: -40, rarity: 'epic' },
  { id: 'reunion-platter', name: '團圓大盤', nameEn: 'Reunion Platter', slot: 'back', img: '/doll/item-reunion-platter.webp', scale: 0.67, cx: 0.48, cy: 0.48, rot: 0, rarity: 'epic' },
  { id: 'wings-angel', name: '天使白翼', nameEn: 'Angel Wings', slot: 'back', img: '/doll/item-wings-angel.webp', scale: 1.1, cx: 0.46, cy: 0.59, rot: 0, rarity: 'rare' },
  { id: 'wings-bamboo', name: '翠竹龍翼', nameEn: 'Bamboo Dragon Wings', slot: 'back', img: '/doll/item-wings-bamboo.webp', scale: 0.92, cx: 0.48, cy: 0.705, rot: 0, rarity: 'epic' },
]

/** 新生入會即解鎖的初始裝飾 */
export const STARTER_ITEMS = ['wings-angel']

export const itemById = (id?: string): Item | undefined => ITEMS.find(i => i.id === id)

export const RARITY_STYLE: Record<Item['rarity'], { label: string; color: string }> = {
  common: { label: '普通', color: '#a89a78' },
  rare: { label: '稀有', color: '#6ab0e0' },
  epic: { label: '史詩', color: '#c08ae8' },
  legend: { label: '傳說', color: '#f0cd6b' },
}

export const SLOT_LABEL: Record<Slot, string> = { head: '頭部', handL: '左手', handR: '右手', back: '背部' }

// ---------------- 任務卡池（對齊備課資訊台每日課程） ----------------

export interface Mission {
  id: string
  day: number // 0 = 日常
  title: string
  titleEn: string
  desc: string
  npcId: string
  stars: 1 | 2 | 3
  boss?: boolean
  maxExp: number
  loot?: string
}

export const MISSIONS: Mission[] = [
  // 日常
  { id: 'dailycalls', day: 0, title: '四大口令全隊達成', titleEn: 'Four Calls', desc: '老師喊口令，全隊快速正確回應：Little Oysters→Listen! Green Chopsticks→Go! Golden Spoon→Freeze! Save the table→Now!', npcId: 'judge', stars: 1, maxExp: 30 },
  { id: 'cleanup', day: 0, title: '整潔小尖兵', titleEn: 'Clean-Up Crew', desc: 'Save the table! 下課前桌面地面收拾乾淨、桌椅排整齊，全隊一起完成。', npcId: 'judge', stars: 1, maxExp: 25 },
  { id: 'englishstar', day: 0, title: '勇敢開口說英語', titleEn: 'Brave English', desc: '主動用英文回答或提問，全隊每人至少一次。太小聲御廚會笑我們——again!', npcId: 'oyster-fairy', stars: 1, maxExp: 30 },
  { id: 'teamwork', day: 0, title: '神隊友時刻', titleEn: 'Super Teammate', desc: '主動幫助同學：借東西、教英文、打氣加油，被老師看見才算數！', npcId: 'guild-master', stars: 1, maxExp: 25 },
  { id: 'quietline', day: 0, title: '整隊迅速又安靜', titleEn: 'Silent Line', desc: '集合整隊時，全隊 10 秒內安靜排好隊伍。', npcId: 'judge', stars: 1, maxExp: 20 },
  { id: 'praise', day: 0, title: '讚美咒語', titleEn: 'Praise Spell', desc: '他組發表後，全場齊喊 Good job! You are amazing! 給予最熱烈的鼓勵。', npcId: 'judge', stars: 1, maxExp: 30 },
  // DAY 1 勇者的誕生
  { id: 'herooath', day: 1, title: '勇者宣誓', titleEn: "Hero's Oath", desc: '全隊大聲宣誓：I am a Tainan hero! 我會合作、尊重、勇敢開口說英語！', npcId: 'guild-master', stars: 1, maxExp: 35, loot: 'bandana' },
  { id: 'teamname', day: 1, title: '英文隊名共創', titleEn: 'Team Name', desc: '全組討論出英文隊名，上台大聲發表：Hello! We are the ___ Team!', npcId: 'guild-master', stars: 2, maxExp: 50 },
  { id: 'fivesenses', day: 1, title: '五感觀察家鄉味', titleEn: 'Five Senses', desc: '用五感句型 I see / hear / touch / smell / taste 觀察家鄉食材，全員完成學習單。', npcId: 'oyster-fairy', stars: 2, maxExp: 50 },
  { id: 'pineappleart', day: 1, title: '鳳梨蝦球紙藝拼貼', titleEn: 'Pineapple Shrimp Art', desc: 'Color! Cut! Paste! 完成鳳梨蝦球拼貼並介紹：This is my pineapple shrimp.', npcId: 'chef-heir', stars: 2, maxExp: 60, loot: 'magic-chopsticks' },
  // DAY 2 元素的秘密
  { id: 'filter', day: 2, title: '濾水魔法師', titleEn: 'Water Wizard', desc: 'First cotton, next sand and stones! 小組完成濾水器並用英文說出發現：The water is clean!', npcId: 'oyster-fairy', stars: 2, maxExp: 60, loot: 'crystal-bowl' },
  { id: 'ingredient', day: 2, title: '食材偵探', titleEn: 'Ingredient Detective', desc: '正確說出五個食材英文：oyster、bamboo、shrimp、pineapple、clam！', npcId: 'merchant', stars: 2, maxExp: 45 },
  { id: 'blooket', day: 2, title: '英語擂台挑戰', titleEn: 'Blooket Arena', desc: '全隊參加英語問答擂台，互相提醒答案、一起拿下高分，讓御廚親自頒獎！', npcId: 'golden-chef', stars: 2, maxExp: 55 },
  // DAY 3 市集大冒險
  { id: 'market', day: 3, title: '市集英語採買', titleEn: 'Market Mission', desc: '用 How much? / I would like ___ 完成採買，全組都開口才算成功，採買成功解鎖蛤蜊！', npcId: 'merchant', stars: 3, maxExp: 70 },
  { id: 'bargain', day: 3, title: '採買精算師', titleEn: 'Smart Shopper', desc: '在預算內買齊清單食材，不多不少剛剛好，還能說出 because it is fresh!', npcId: 'merchant', stars: 2, maxExp: 50 },
  { id: 'restaurant', day: 3, title: '勇者餐館點餐', titleEn: 'Ordering Challenge', desc: '點菜大挑戰！小組合作完成菜單分類與點餐：May I have the ___, please?', npcId: 'chef-heir', stars: 2, maxExp: 60, loot: 'iron-wok' },
  // DAY 4 說書人特訓
  { id: 'storyteller', day: 4, title: '傳說菜譜撰寫', titleEn: 'Legend Recipe', desc: '完成傳說菜譜與說書草稿，每個人都寫下自己負責的一句英文。', npcId: 'chef-heir', stars: 2, maxExp: 55, loot: 'recipe' },
  { id: 'rehearsal', day: 4, title: '說書大排演', titleEn: 'Grand Rehearsal', desc: '組內完整跑一次：進場→定點→說書→動作→結尾，通過御廚預審（今天只給鼓勵！）。', npcId: 'golden-chef', stars: 2, maxExp: 60, loot: 'reunion-platter' },
  { id: 'bodymagic', day: 4, title: '肢體魔法特訓', titleEn: 'Body Magic', desc: '說書人肢體特訓：聲音、表情、動作三合一，全員跟上指令完成練習。', npcId: 'chef-heir', stars: 1, maxExp: 40 },
  // DAY 5 傳說大逆襲
  { id: 'pitch', day: 5, title: '傳說菜發表', titleEn: 'Legend Pitch', desc: '舉起組上最美的作品，輪流用 3 句英文介紹：顏色、食材、口感，征服全場！', npcId: 'oyster-fairy', stars: 3, maxExp: 90, boss: true, loot: 'chef-hat' },
  { id: 'finalstory', day: 5, title: '全英文說書辦桌', titleEn: 'Storytelling Banquet', desc: '在自組辦桌前完成全英文說書發表，讓金湯匙御廚心服口服！', npcId: 'golden-chef', stars: 3, maxExp: 100, boss: true },
  { id: 'legend', day: 5, title: '傳說的勝利', titleEn: "Legend's Triumph", desc: '御廚認輸了！全體歡呼：We are the heroes of Tainan! 完成五日冒險。', npcId: 'golden-chef', stars: 3, maxExp: 120, boss: true, loot: 'golden-spoon' },
]

// ---------------- 行為判定 ----------------

export interface Behavior { id: string; label: string; exp: number; icon: string }

export const POSITIVE_BEHAVIORS: Behavior[] = [
  { id: 'speak', label: '勇敢發言', exp: 10, icon: '🗡️' },
  { id: 'teammate', label: '神隊友', exp: 15, icon: '🤝' },
  { id: 'focus', label: '專注聽講', exp: 10, icon: '👁️' },
  { id: 'order', label: '守序自律', exp: 10, icon: '🛡️' },
  { id: 'quest-done', label: '任務達成', exp: 20, icon: '📜' },
  { id: 'creative', label: '創意爆發', exp: 15, icon: '✨' },
  { id: 'clean', label: '整潔小尖兵', exp: 10, icon: '🧹' },
]

export const NEGATIVE_BEHAVIORS: Behavior[] = [
  { id: 'distract', label: '分心走神', exp: -5, icon: '💤' },
  { id: 'chaos', label: '擾亂秩序', exp: -10, icon: '🌪️' },
  { id: 'late', label: '冒險遲到', exp: -5, icon: '⏰' },
  { id: 'lost', label: '裝備遺失', exp: -5, icon: '🎒' },
]

// ---------------- 命運一擲 ----------------

export interface FateRoll {
  die: number
  mult: number
  label: string
}

export function rollFate(): FateRoll {
  const die = 1 + Math.floor(Math.random() * 6)
  if (die <= 3) return { die, mult: 1, label: '穩定發揮' }
  if (die <= 5) return { die, mult: 1.5, label: '表現出色' }
  return { die, mult: 2, label: '命運暴擊！' }
}

// ---------------- 命運挑戰卡（命運祭壇：抽人＋抽挑戰，成功加 EXP） ----------------

export interface Challenge {
  id: string
  day: number // 0 = 日常
  text: string
  textEn: string
  exp: number
}

export const CHALLENGES: Challenge[] = [
  // 日常
  { id: 'c-food', day: 0, text: '介紹自己最喜歡的台南美食', textEn: 'My favorite Tainan food is ___ (3 句)', exp: 15 },
  { id: 'c-calls', day: 0, text: '獨自完成四大口令挑戰', textEn: 'Four Calls, solo!', exp: 10 },
  { id: 'c-teach', day: 0, text: '教會一位同學一句英文', textEn: 'Teach a friend one English sentence', exp: 15 },
  // D1
  { id: 'c-oath', day: 1, text: '大聲說出勇者誓言', textEn: 'I am a Tainan hero!', exp: 15 },
  { id: 'c-art', day: 1, text: '介紹自己的鳳梨蝦球作品', textEn: 'This is my pineapple shrimp.', exp: 15 },
  { id: 'c-senses', day: 1, text: '用五感句型描述一樣食材', textEn: 'I see / smell / taste ___', exp: 20 },
  // D2
  { id: 'c-ingredients', day: 2, text: '說出五個食材英文', textEn: 'oyster, bamboo, shrimp, pineapple, clam', exp: 20 },
  { id: 'c-filter', day: 2, text: '用英文說出濾水步驟', textEn: 'First cotton, next sand and stones!', exp: 20 },
  // D3
  { id: 'c-price', day: 3, text: '用英文問價錢並完成採買', textEn: 'How much is it? I would like ___', exp: 20 },
  { id: 'c-order', day: 3, text: '用英文點三道菜', textEn: 'May I have the ___, please?', exp: 20 },
  // D4
  { id: 'c-dish', day: 4, text: '用英文介紹一道傳說菜', textEn: '3 句：顏色、食材、口感', exp: 25 },
  { id: 'c-line', day: 4, text: '肢體魔法：大聲＋動作演出一句台詞', textEn: 'Say it loud with body magic!', exp: 20 },
  // D5
  { id: 'c-story', day: 5, text: '完美演出自己的說書台詞', textEn: 'Your storytelling line, perfectly!', exp: 30 },
  { id: 'c-cheer', day: 5, text: '帶領全場歡呼', textEn: 'We are the heroes of Tainan!', exp: 25 },
]

export const challengesForDay = (day: number): Challenge[] =>
  CHALLENGES.filter(c => (day >= 1 && day <= 5 ? c.day === day || c.day === 0 : c.day === 0))

// ---------------- 隊伍圖示 ----------------

export interface ClassIcon { id: string; name: string; img: string }

/** 隊伍專用圖示（對照老師提供的檔名圖片） */
export const CLASS_ICONS: ClassIcon[] = [
  { id: 'team-bamboo', name: '竹筍勇者團', img: '/characters/team-bamboo.webp' },
  { id: 'team-oyster', name: '鮮蚵勇者團', img: '/characters/team-oyster.webp' },
  { id: 'chopstick-hero', name: '綠竹筷勇者', img: '/characters/chopstick-hero.webp' },
]

/** 解析隊伍圖示：先看隊伍專用圖，再看 NPC 頭像 */
export function classIconImg(iconJobId?: string): string {
  const t = CLASS_ICONS.find(i => i.id === iconJobId)
  if (t) return t.img
  return npcById(iconJobId).img
}

// ---------------- 線上炒菜／線上辦桌：食材與菜色 ----------------

export interface Ingredient {
  id: string
  en: string
  zh: string
  /** @deprecated 保留相容；UI 請優先用 img */
  emoji: string
  /** 食材圖示（SVG/PNG） */
  img: string
  price: number
  cat: 'seafood' | 'veg' | 'dessert' | 'meat' | 'season'
}

export const INGREDIENTS: Ingredient[] = [
  { id: 'oyster', en: 'Oyster', zh: '蚵仔', emoji: '🦪', img: '/kitchen/ing-oyster.svg', price: 80, cat: 'seafood' },
  { id: 'shrimp', en: 'Shrimp', zh: '蝦子', emoji: '🦐', img: '/kitchen/ing-shrimp.svg', price: 100, cat: 'seafood' },
  { id: 'clam', en: 'Clam', zh: '蛤蜊', emoji: '🐚', img: '/kitchen/ing-clam.svg', price: 60, cat: 'seafood' },
  { id: 'bamboo', en: 'Bamboo shoots', zh: '竹筍', emoji: '🎍', img: '/kitchen/ing-bamboo.svg', price: 40, cat: 'veg' },
  { id: 'mushroom', en: 'Mushroom', zh: '香菇', emoji: '🍄', img: '/kitchen/ing-mushroom.png', price: 50, cat: 'veg' },
  { id: 'pineapple', en: 'Pineapple', zh: '鳳梨', emoji: '🍍', img: '/kitchen/ing-pineapple.png', price: 60, cat: 'veg' },
  { id: 'rice', en: 'Rice', zh: '米', emoji: '🌾', img: '/kitchen/ing-rice.png', price: 30, cat: 'veg' },
  { id: 'chicken', en: 'Chicken', zh: '雞肉', emoji: '🍗', img: '/kitchen/ing-chicken.png', price: 90, cat: 'meat' },
  { id: 'tangyuan', en: 'Tangyuan', zh: '湯圓', emoji: '🍡', img: '/kitchen/ing-tangyuan.svg', price: 30, cat: 'dessert' },
  { id: 'peanut', en: 'Peanut powder', zh: '花生粉', emoji: '🥜', img: '/kitchen/ing-peanut.png', price: 20, cat: 'season' },
  { id: 'sugar', en: 'Sugar', zh: '砂糖', emoji: '🍬', img: '/kitchen/ing-sugar.svg', price: 10, cat: 'season' },
]

export const ingredientById = (id: string): Ingredient | undefined => INGREDIENTS.find(i => i.id === id)

/** 價格猜測選項 */
export const PRICE_CHOICES = [10, 20, 30, 40, 50, 60, 80, 100]

export interface Dish {
  id: string
  name: string
  nameEn: string
  /** @deprecated 保留相容；UI 請優先用 img */
  emoji: string
  /** 料理圖示（SVG/PNG） */
  img: string
  needs: string[] // ingredient ids
  adj: string // 課程形容詞
  adjZh: string
}

export const DISHES: Dish[] = [
  { id: 'pineapple-shrimp', name: '鳳梨蝦球', nameEn: 'Pineapple Shrimp Balls', emoji: '🍤', img: '/kitchen/dish-pineapple-shrimp.svg', needs: ['shrimp', 'pineapple', 'sugar'], adj: 'crispy', adjZh: '酥脆的' },
  { id: 'oyster-ricecake', name: '鮮蚵竹筍米糕', nameEn: 'Oyster Bamboo Rice Cake', emoji: '🍚', img: '/kitchen/dish-oyster-ricecake.svg', needs: ['oyster', 'bamboo', 'rice', 'mushroom'], adj: 'fresh', adjZh: '新鮮的' },
  { id: 'clam-soup', name: '蛤蜊香菇雞湯', nameEn: 'Clam Mushroom Chicken Soup', emoji: '🍲', img: '/kitchen/dish-clam-soup.png', needs: ['clam', 'mushroom', 'chicken'], adj: 'warm', adjZh: '暖呼呼的' },
  { id: 'fried-tangyuan', name: '炸湯圓', nameEn: 'Fried Tangyuan', emoji: '🍡', img: '/kitchen/dish-fried-tangyuan.svg', needs: ['tangyuan', 'peanut', 'sugar'], adj: 'sweet', adjZh: '甜甜的' },
]

export const dishById = (id: string): Dish | undefined => DISHES.find(d => d.id === id)

/** 上台發表句型卡（配合教案：超簡單三句） */
export function dishSentenceCards(teamName: string, dishes: Dish[]): string[] {
  const lines: string[] = [`We are Team ${teamName || '___'}.`]
  for (const d of dishes) {
    lines.push(`This is ${d.nameEn}. It is ${d.adj}!`)
  }
  lines.push('Thank you!')
  return lines
}

export const CLASS_COLORS = ['#7a9e4e', '#d4a437', '#c96f4a', '#5e8a7a', '#8a6d9e', '#b0526b']

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)
