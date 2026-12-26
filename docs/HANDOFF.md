# kana-drill 專案交接

## 目前狀態

- **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**
- **版號**：`v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`）
- **本機路徑**：`C:\projects\webApp\kana-drill`
- **預計 GitHub 儲存庫與正式網址**：`peterkuo/kana-drill` → `https://peterkuo.github.io/kana-drill/`（主分支 `main` 根目錄，公開 Pages，**本次未執行 `gh repo create`、未推送、未修改 `webApps`**）
- **公投定位**：Top 100 #051｜語言教育與數理考試｜對標 Duolingo Japanese / Drops / Kana｜類別 (C) 可泛化工具（不標記 `data-region`）

## 核心功能與架構

- `index.html` / `style.css` / `app.js`：和紙靛藍極簡文具風格，開箱預設進入「描紅（Trace）」頁面並載入 `あ`（`a`），支援 3 分頁（描紅、五十音、測驗）。
- `kana-data.js`：完整 104 假名資料（清音 46＋濁／半濁音 25＋拗音 33），含平片假名、羅馬拼音、例詞與中英釋義。
- `kana-strokes.js`：46 平假名與 46 片假名正規化筆順折線（濁音、半濁音與拗音自動組合位移），特別區分 `シ/ツ`、`ソ/ン` 筆畫方向。
- `tools/icons.mjs`：純 Node zlib 產生 180/192/512 靛藍和紙描紅 `あ` PNG 圖示（零外部素材）。
- `locales.js` 與 `tools/directory-names.json`：完整 18 語系（`en` 預設、`zh-TW`、`zh-CN`、`ja`、`ko`、`es`、`pt`、`fr`、`de`、`it`、`ru`、`tr`、`ar` RTL、`hi`、`bn`、`id`、`vi`、`th`）。
- 內建一鍵 JSON 匯出／匯入備份、兩段式重置確認、無日語語音時自動降級顯示羅馬拼音提示、鍵盤快捷鍵（測驗 `1`–`4`、`R`、`Enter`）與 `offline.html` 離線單檔下載。

## 統計與隱私

- GoatCounter 共用端點：`https://taione.goatcounter.com/count`，限定正式站 `/kana-drill/` 與 `/kana-drill/index.html`，排除查詢參數、離線啟動與本機預覽。
- 回報意見連結：`https://peterkuo.github.io/webApps/feedback/?app=kana-drill&lang=en`（離線白名單精確前綴）。
- 所有學習紀錄與測驗數據僅存於本機 `localStorage`（`kana-drill.language`、`kana-drill.state.v1`）。

## 驗證指令與結果

- 執行指令：
  - `node tools/icons.mjs`
  - `node tools/prepare-preview.mjs`
  - `node --test tools/verify.mjs`
  - `node ../webapp-kit/tools/stability-lint.mjs kana-drill`
  - `node ../webapp-kit/tools/stability-smoke.mjs kana-drill`
  - 暫存 CDP 端對端驗證腳本（描紅、五十音、測驗流程、`de`/`ar` RTL、`file://` `offline.html`、桌面 `1280×800` 與手機 `390×844` 無溢位與 Hit-Test，測完刪除）
- 結果（2026-12-26 本機實測全部通過）：
  - `node tools/icons.mjs`：產生 `icons/app-{180,192,512}.png`（尺寸與 PNG 標頭已驗證）
  - `node tools/prepare-preview.mjs`：`Preview v001`（重建 `offline.html`）
  - `node --test tools/verify.mjs`：**20/20 PASS**（含 18 語系完整度、`offline.html` 單檔與 MIT 授權、`history.mjs` 隔離、GoatCounter 隱私範圍、無孤兒控件、104 假名與筆順座標完整性）
  - `node ../webapp-kit/tools/stability-lint.mjs kana-drill`：**PASS**（0 error, 0 warn）
  - `node ../webapp-kit/tools/stability-smoke.mjs kana-drill`：**PASS**（5/5 gates）
  - 無頭 Edge CDP 暫存驗證腳本（測完已刪）：重複 `id`=0、無寫死根路徑、桌面 `1280×800` 與手機 `390×844` 無水平溢位與遮擋 Hit-Test 通過、`zh-TW`/`en`/`de`/`ar` (RTL)/`ja` 通過、描紅（切平片假名、模擬繪圖、筆順動畫、復原、清除、標記熟練與重載保存）、五十音（46/25/33 篩選）、測驗（完整 10 題至結算卡、分享、開新輪）、說明頁與兩段重置、`file://` `offline.html` 實開 0 `console.error` / `pageerror`。
  - 視覺截圖複核完成：修正了手機頁首換行與描紅底稿 `あ` 筆順貼合比例（`0.84` 縮放對齊 `82px` 水印），重測 4 項全綠。

## 待 GH 發布員與實機待測項目

- 待 GH 發布員單線建立 `peterkuo/kana-drill` 公開倉、推送 `main`、啟用 Pages、驗證正式站與 GoatCounter 請求、投遞 `directory-queue` 同步 `webApps` 公開清單。
- 待實機驗證：iOS Safari / iPadOS / Android Chrome 之 Web Speech `ja-JP` 語音實際發聲與語速、Apple Pencil／手指描紅延遲、加入主畫面圖示名稱與離線啟動、手動更新流程。
- 轉正（移除 `Beta`）前須補跑 5 角色黑盒假人驗貨（Persona QA）。

## 本機清單與鎖狀態

- 已於 `webapp-kit` 執行 `node tools/catalog.mjs --add kana-drill "五十音速記練字"` 與 `--refresh` 登記 Local 清單。
- 收尾完成後立即釋放 `kana-drill` 專案鎖。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T14:38:03.426Z
- **GitHub 儲存庫**：https://github.com/peterkuo/kana-drill（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/kana-drill/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs kana-drill --sync --queue` 投遞至 `webApps` 待合批收錄。
