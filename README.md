# WinterCheck v2 — 寒假極簡打卡與待辦管理

淺色簡約風（Light Mode）的桌機雙欄式寒假打卡與待辦網頁 App，全面移除分類標籤與週次概念，保持扁平、高留白與低視覺干擾；以 **React + Vite + TypeScript + Tailwind CSS + Radix UI + Lucide Icons + Vite PWA** 建置並部署於 GitHub Pages。

## 主要功能

- **寒假區間與免打卡休息日（不斷連、不扣分）**
  - 預設區間：**2027/1/11（一）～ 2/21（日）**（共 42 天、應打卡 25 天，可於設定自由調整）。
  - **週末免打卡**（週六、週日）與 **2027 春節連假免打卡**（2/4 小年夜 ～ 2/10 初五），月曆顯示 `休` 與農曆節日標籤（小年夜／除夕／初一～初五）。
  - **單日臨時休假開關**：可將任意一天設為臨時休假，不扣完成率且 **Streak 連續天數自動跳過休假日**。
- **扁平極簡清單設計（無分類標籤、無週次）**
  - **每日固定打卡（Daily Habits）**：預設 4 項（讀英文 20 至 30 分鐘、閱讀 25 至 30 頁、網頁專案推進 30 分鐘、隨手錄製短片或拍照素材），支援新增、編輯、停用（保留歷史紀錄）與連續天數（Streak）。
  - **當日單次待辦（綁定日期）**：僅限特定日期、不跨日順延，`Enter` 快速新增、行內編輯與刪除復原。
  - **寒假目標（`backlogTodos`，獨立區塊）**：置於月曆下方獨立卡片（雙欄網格、可收合），內建 10 項預設寒假目標，隨時新增與打勾。
  - **今日記事（Daily Journal）**：置於右側當日面板下方，輸入即時儲存，月曆以小筆記圖示標記有記事的日子。
- **寒假回顧與記事時間軸（Recap）**
  - 彙整全完成天數、總體完成率、寒假目標進度、各習慣達成次數與最長連續天數，以及可關鍵字搜尋與複製 Markdown 的記事時間軸。
- **桌機快捷鍵與一鍵回今天**
  - 預設開啟於「今天」（不提前跳至 1/11）；`←` / `→` 換日、`T` 今天、`N` 當日待辦、`G` 寒假目標、`J` 今日記事、`R` 寒假回顧。
- **離線可用 PWA + 全面自訂 UI 元件**
  - 禁用原生 Checkbox / Date Picker / `alert` / `confirm` / `prompt`；內建 Web App Manifest、PNG / Maskable / Apple Touch 圖示與 Workbox Service Worker 離線快取，支援一鍵「安裝 App」。
- **本地優先儲存與雲端備份**
  - 即時寫入 `localStorage`，支援 JSON 匯出／匯入、Google Sheets + Apps Script（內建 `Code.gs` 範本）與 GitHub Gist 私人備份。

## 本地開發與驗證

```bash
npm install
npm run dev
npm run lint
npm run build
npm run test:e2e
```
