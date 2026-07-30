# 廚房素材（Kenney CC0）

## 一鍵抓取

```powershell
cd "G:\CC\Kimi_Agent_教室管理与纸娃娃\app"
node scripts/fetch-kenney-kitchen.mjs
```

- 授權：[Kenney Food Kit](https://kenney.nl/assets/food-kit) **CC0**
- 輸出：`public/kitchen/` + `kenney-inventory.json`
- 暫存：`.tmp-kenney-food/`（已在 `.gitignore`）

## 手動下載

1. 開 https://kenney.nl/assets/food-kit 下載 zip  
2. 放到 `app/.tmp-kenney-food/kenney_food-kit.zip`  
3. 再執行 `node scripts/fetch-kenney-kitchen.mjs`

## 與遊戲對應

遊戲預設讀 **SVG**（`ing-oyster.svg` 等）。  
若 Kenney 產出 `ing-oyster.png`，可：

1. 在 `contracts/guild.ts` 把對應 `img` 改成 `.png`，或  
2. 用圖片編輯軟體轉成你要的 2D 貼紙風格後覆蓋 SVG 路徑。

解壓後若檔名對不到，編輯 `scripts/fetch-kenney-kitchen.mjs` 的 `RENAME_MAP`。
