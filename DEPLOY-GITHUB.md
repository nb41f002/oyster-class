# GitHub 部署教學（紙娃娃／美食勇者冒險公會）

本專案**不是**純靜態網頁：正式線上模式需要 **Node 後端 + MySQL**。  
GitHub 適合放原始碼；若要「像以前一樣上傳資料夾」，可以，但**不要**上傳 `node_modules`。

---

## 一、建議目錄（上傳什麼）

只上傳 **`app/` 專案根目錄內容**（或整個 monorepo 裡的 `app` 資料夾）。

### ✅ 要上傳

```
app/
  api/
  contracts/
  db/
  public/          ← 圖片、kitchen 圖示、紙娃娃素材
  src/
  package.json
  package-lock.json
  vite.config.ts
  tsconfig*.json
  drizzle.config.ts
  Dockerfile
  HOW-TO-RUN.md
  DEPLOY-GITHUB.md
  ...
```

### ❌ 不要上傳

```
node_modules/      ← 很大，由 npm ci 安裝
dist/              ← build 產物，伺服器上再生成
.env               ← 有密鑰；用 GitHub Secrets / 主機環境變數
*.log
.DS_Store
public/_wing-shots/   ← 可選：開發用截圖
public/_src-*.png
public/_fix-*.html
public/_debg-*.html
public/_export-*.html
```

---

## 二、方式 A：Git 上傳（推薦，和「原本系統」同一套路）

### 1. 第一次

在 **`app` 目錄**（有 `package.json` 的那層）：

```powershell
cd "G:\CC\Kimi_Agent_教室管理与纸娃娃\app"

git init
git remote add origin https://github.com/nb41f002/oyster-camp.git

# 若遠端已有內容，先拉
git fetch origin
git checkout -b main

# 建議加 .gitignore（若還沒有）
```

`.gitignore` 最小內容：

```gitignore
node_modules
dist
.env
.env.*
!.env.example
*.log
.DS_Store
public/_wing-shots
public/_src-*.png
```

```powershell
git add .
git status
git commit -m "feat: oyster camp guild + kitchen host/player"
git push -u origin main
```

### 2. 之後更新

```powershell
cd "G:\CC\Kimi_Agent_教室管理与纸娃娃\app"
git add .
git commit -m "update kitchen and paper doll"
git push
```

### 3. 遠端主機（有 Docker）

若主機用 Dockerfile（專案內建）：

```bash
git pull
docker build -t oyster-camp .
# 需注入 DATABASE_URL、APP_ID、APP_SECRET
docker run -p 3001:3000 --env-file .env oyster-camp
```

注意：映像內 `EXPOSE 3000` 是容器埠；對外可 map 成 3001。  
本機開發埠已固定 **3001**（`vite.config.ts`）。

### 4. 遠端主機（無 Docker，裸 Node）

```bash
git pull
npm ci
cp .env.example .env   # 編輯填入 DATABASE_URL 等
npm run db:push        # 或 db:migrate
npm run build
npm start
```

---

## 三、方式 B：網頁拖放 ZIP（不推薦，但可以）

1. **不要**壓整個含 `node_modules` 的資料夾。  
2. 在 `app` 下只打包原始碼（可用 GitHub「Upload files」多檔上傳，或本機：

```powershell
cd "G:\CC\Kimi_Agent_教室管理与纸娃娃\app"
# 用 7zip / 檔案總管：排除 node_modules、dist 後壓縮
```

3. GitHub → repo → **Add file → Upload files** → 解壓後結構必須看得到 `package.json` 在根或 `app/` 根。  
4. 主機仍要 `npm ci` + build，**不能**只丟 zip 就當網站開。

---

## 四、環境變數（正式上線必填）

複製 `.env.example`：

```env
APP_ID=oyster-camp
APP_SECRET=請改成一串長隨機字
DATABASE_URL=mysql://user:pass@host:3306/oyster_camp
```

- **本機演示**可不填 DB（進站選「本機演示」）。  
- **線上公會／房間碼同步**一定要 MySQL。

---

## 五、本機開發埠

- 紙娃娃專案：`http://localhost:3001`（`strictPort: true`）  
- 勿與司辰的 3000 衝突  

```powershell
cd "G:\CC\Kimi_Agent_教室管理与纸娃娃\app"
npm install
npm run dev
```

---

## 六、教師／學生端怎麼給現場用

| 角色 | 入口 |
|------|------|
| 教師 | 建立公會 或「教師端·本機演示」 |
| 學生平板 | 同一網址 →「用房間碼加入」→ 選**學生端** → 輸入 6 碼 |

教師在「中央廚房」可設價、揭曉；學生看不到真實價格。  
線上辦桌：學生組菜完成後「待老師確認」，教師按確認才上桌／加分。

---

## 七、常見問題

| 狀況 | 處理 |
|------|------|
| 白畫面 | 必須 `npm run build` 或 `npm run dev`，不能雙擊 index.html |
| 建立公會失敗 | 檢查 `DATABASE_URL` 與 migration |
| 只要展示不要 DB | 用「本機演示」；部署靜態時僅支援此模式 |
| push 太大 | 確認沒提交 `node_modules` |

---

## 八、建議流程（你部署前）

1. 本機 `npm run dev` → 教師端／學生端各測一次廚房  
2. `git status` 確認無 `.env`、`node_modules`  
3. `git push` 到 `nb41f002/oyster-camp`  
4. 主機 pull → 設 env → build → start  

若你希望改成 **GitHub Pages 純靜態** 或 **Netlify 前端 + 外部 API**，再說一聲我可以另寫設定檔（這份文件以「完整 Node 專案上傳 GitHub」為主）。
