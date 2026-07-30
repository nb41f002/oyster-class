#!/usr/bin/env node
/**
 * A. 下載 Kenney Food Kit (CC0) 並把 2D/預覽圖對應到 public/kitchen/
 *
 * 用法：
 *   node scripts/fetch-kenney-kitchen.mjs
 *
 * 下載來源：https://kenney.nl/assets/food-kit （CC0）
 * 若自動下載失敗，請手動下載 zip 放到 .tmp-kenney-food/kenney_food-kit.zip 再重跑。
 *
 * 注意：Food Kit 以 3D 為主，腳本會盡量抓 PNG/JPG 預覽圖。
 * 對應不到的項目會列在 public/kitchen/kenney-inventory.json 的 missing。
 * 也可手動把圖放到 public/kitchen/ 並用 RENAME_MAP 的檔名。
 */
import { createWriteStream, existsSync, mkdirSync, readdirSync, copyFileSync, statSync, writeFileSync } from 'fs'
import { pipeline } from 'stream/promises'
import { execSync } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import { Readable } from 'stream'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const OUT = path.join(ROOT, 'public', 'kitchen')
const TMP = path.join(ROOT, '.tmp-kenney-food')
const ZIP_URL =
  'https://kenney.nl/media/pages/assets/food-kit/83086fa91c-1719418518/kenney_food-kit.zip'
const ZIP_PATH = path.join(TMP, 'kenney_food-kit.zip')

/** Kenney 檔名關鍵字 → 本專案穩定檔名（可依實際解壓結果擴充） */
const RENAME_MAP = {
  // 本遊戲食材
  oyster: 'ing-oyster.png',
  shrimp: 'ing-shrimp.png',
  prawn: 'ing-shrimp.png',
  clam: 'ing-clam.png',
  shell: 'ing-clam.png',
  bamboo: 'ing-bamboo.png',
  mushroom: 'ing-mushroom.png',
  pineapple: 'ing-pineapple.png',
  rice: 'ing-rice.png',
  chicken: 'ing-chicken.png',
  meat: 'ing-chicken.png',
  dumpling: 'ing-tangyuan.png',
  tangyuan: 'ing-tangyuan.png',
  peanut: 'ing-peanut.png',
  sugar: 'ing-sugar.png',
  // 菜
  soup: 'dish-clam-soup.png',
  stew: 'dish-clam-soup.png',
  ricebowl: 'dish-oyster-ricecake.png',
  // 道具
  pot: 'ui-pot.png',
  pan: 'ui-plate.png',
  plate: 'ui-plate.png',
  bowl: 'ui-plate.png',
}

function ensureDir(d) {
  if (!existsSync(d)) mkdirSync(d, { recursive: true })
}

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name)
    if (statSync(p).isDirectory()) walk(p, acc)
    else acc.push(p)
  }
  return acc
}

function matchKey(basename) {
  const lower = basename.toLowerCase().replace(/[\s_\-]+/g, '')
  // longer keys first
  const keys = Object.keys(RENAME_MAP).sort((a, b) => b.length - a.length)
  for (const key of keys) {
    if (lower.includes(key.replace(/[\s_\-]+/g, ''))) return key
  }
  return null
}

async function download(url, dest) {
  console.log('Downloading', url)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading Kenney zip`)
  const body = Readable.fromWeb(res.body)
  await pipeline(body, createWriteStream(dest))
  console.log('Saved', dest)
}

function unzip(zip, dest) {
  ensureDir(dest)
  try {
    execSync(`unzip -o "${zip}" -d "${dest}"`, { stdio: 'inherit' })
    return
  } catch {
    /* try powershell */
  }
  try {
    execSync(
      `powershell -NoProfile -Command "Expand-Archive -Force -Path '${zip.replace(/'/g, "''")}' -DestinationPath '${dest.replace(/'/g, "''")}'"`,
      { stdio: 'inherit' },
    )
  } catch (e) {
    throw new Error('unzip failed. Install unzip or use Expand-Archive manually.')
  }
}

async function main() {
  ensureDir(OUT)
  ensureDir(TMP)

  if (!existsSync(ZIP_PATH)) {
    try {
      await download(ZIP_URL, ZIP_PATH)
    } catch (e) {
      console.error('自動下載失敗：', e.message)
      console.error('請手動下載 CC0 zip 放到：', ZIP_PATH)
      console.error('https://kenney.nl/assets/food-kit')
      process.exit(1)
    }
  } else {
    console.log('Zip already present, skip download')
  }

  const extractDir = path.join(TMP, 'extract')
  unzip(ZIP_PATH, extractDir)

  const files = walk(extractDir).filter(f => /\.(png|jpg|jpeg|webp)$/i.test(f))
  console.log(`Found ${files.length} image files`)

  const used = new Set()
  let copied = 0
  for (const file of files) {
    const base = path.basename(file, path.extname(file))
    const key = matchKey(base)
    if (!key) continue
    const targetName = RENAME_MAP[key]
    if (used.has(targetName)) continue
    copyFileSync(file, path.join(OUT, targetName))
    used.add(targetName)
    copied++
    console.log('→', targetName, 'from', path.relative(extractDir, file))
  }

  const inventory = {
    source: 'Kenney Food Kit (CC0)',
    url: 'https://kenney.nl/assets/food-kit',
    zip: ZIP_URL,
    files: readdirSync(OUT).filter(f => /\.(png|jpg|webp|svg)$/i.test(f)),
    mapped: [...used],
    missing: [...new Set(Object.values(RENAME_MAP))].filter(n => !used.has(n)),
    note: '本專案預設使用 SVG（ing-*.svg）。若有 PNG，可在 contracts 改 img 路徑，或覆蓋同名概念圖。',
  }
  writeFileSync(path.join(OUT, 'kenney-inventory.json'), JSON.stringify(inventory, null, 2))
  console.log(`\nDone. Copied ${copied} assets → public/kitchen`)
  console.log('Missing:', inventory.missing)
  console.log('Inventory: public/kitchen/kenney-inventory.json')
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
