# 如何啟動（本機預覽）

## 為什麼不能直接開 `index.html`？

這是 **Vite + React + TypeScript** 專案：

- `index.html` 只放了 `<div id="root">`，真正程式在 `/src/main.tsx`
- 瀏覽器無法直接執行 `.tsx`、路徑別名 `@/`、`@contracts/`
- 正式線上模式還需要 **tRPC 後端 + MySQL**（多裝置房間同步）

所以必須用開發伺服器（或 build 後再用 `preview`）。

---

## 方式 A：本機演示（推薦，免資料庫）

已內建「本機演示」模式：資料存瀏覽器 `localStorage`，不需 MySQL。

```powershell
cd "G:\CC\Kimi_Agent_教室管理与纸娃娃\app"
npm install --registry https://registry.npmjs.org/
npm run dev
```

瀏覽器開啟：**http://localhost:3001/**

進站後按 **「本機演示（免資料庫）」**  
會自動帶入 4 位測試勇者（白翼 / 竹翼 / 大盤 / 素顏），方便看紙娃娃。

### 全裝備對位測試（靜態頁，推薦調位置用）

```powershell
cd "G:\CC\Kimi_Agent_教室管理与纸娃娃\app\public"
npx --yes serve -l 8765
```

開啟：

- **全裝備（含傾斜 rot）**：http://127.0.0.1:8765/doll-item-test.html  
  頭 / 左手 / 右手 / 背；可調 `scale / cx / cy / rot`  
  調好後「標記」→「複製全部回報」貼給我  
  快捷鍵：`Q`/`E` 旋轉，方向鍵移動，`M` 標記
- 帽子素材對照：http://127.0.0.1:8765/hat-preview.html
- 僅背裝舊頁：http://127.0.0.1:8765/doll-wing-test.html

---

## 方式 B：完整線上公會（需 MySQL）

1. 複製 `.env.example` → `.env`，填入：

```env
APP_ID=local-dev
APP_SECRET=your-secret
DATABASE_URL=mysql://user:pass@127.0.0.1:3306/guild
```

2. 建立資料庫並遷移：

```powershell
npm run db:push
# 或
npm run db:migrate
```

3. 啟動：

```powershell
npm run dev
```

4. 在首頁「建立線上公會」取得 6 位房間碼。

---

## 常見問題

| 狀況 | 原因 | 作法 |
|------|------|------|
| 雙擊 index.html 白畫面 | 沒有 Vite 編譯 | 用 `npm run dev` |
| `npm install` 連到 `npm.mirrors.msh.team` 失敗 | lockfile 殘留舊鏡像 | 已改寫為 registry.npmjs.org；加 `--registry https://registry.npmjs.org/` |
| 建立公會失敗 | 沒有 MySQL | 改按「本機演示」 |
| 翅膀位置不對 | 背裝座標 | 改 `contracts/guild.ts` 的 `ITEMS`，或用 `doll-wing-test.html` 調 |
