# kana-drill 專案規則

此為獨立的 GitHub Pages 純前端靜態 Web App（五十音速記練字 / Kana Drill，9 人陪審團公投榜 #051）。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節；無法存取時讀 [完整規則快照](docs/WEBAPP-RULES.md)。使用繁體中文（台灣）溝通。

- 每次施工先核對 `../webapp-kit/AGENTS.md`、`README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md` 與 `docs/RIGHTS.md`。
- 本專案屬語言教育類 **(C) 可泛化工具**，不標記硬地區限定 `data-region`，支援全 18 語系（`en` 預設、`zh-TW` 與其餘 16 語系）。
- 當前階段為 **`v001 · Beta`**，首發採 **GH 單線發布解耦模式**（本機驗收提交後交由常駐窗口「GH 發布員」單線建倉、啟用 Pages 與投遞 `directory-queue`）。

## 本專案技術與產品底線

- **80/20 純淨核心**：平片假名 104 字對照表（清音 46＋濁／半濁 25＋拗音 33）、筆順描紅與動畫示範、Web Speech API（`ja-JP`）發音（含無日語語音時的羅馬拼音降級提示）、無體力值限制的聽音辨字與看字辨音測驗。
- **零依賴與 iOS Safari 防護**：100% 純靜態 HTML/CSS/JS，無 40MB+ AI 模型、無 WASM/FFmpeg、無外部字型或執行期 CDN。Canvas DPR 上限鎖定為 `2`，觸控區域設 `touch-action: none` 避免繪圖捲動衝突。
- **離線與歷史版本隔離**：JS 僅呼叫 `localStorage.getItem(`、`localStorage.setItem(`、`localStorage.removeItem(`，確保 `tools/history.mjs` 封存隔離檢查通過。
- **紀錄備份**：於「？」說明頁提供一鍵 JSON 匯出／匯入與兩段式確認重置；毀損 `localStorage` 須自動安全回復預設狀態。
- **版號與署名**：`version.js` 維持嚴格格式 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta` 與純文字不可點擊的 `by TaiOne`；MIT 授權與意見箱連結指向 `https://peterkuo.github.io/webApps/feedback/`。
