# WinterCheck — 寒假每日打卡與待辦管理

淺色簡約風（Light Mode）的桌機雙欄式寒假打卡與待辦網頁 App，以 **React + Vite + TypeScript + Tailwind CSS + Radix/shadcn-style UI + Lucide Icons** 建置，支援部署於 GitHub Pages。

## 主要功能

- **寒假區間與免打卡休息日（不斷連、不扣分）**
  - 預設區間：**2027/1/11（一）～ 2/21（日）**（共 42 天、應打卡 25 天）。
  - **週末免打卡**（週六、週日）與 **2027 春節連假免打卡**（2/4 小年夜 ～ 2/10 初五），月曆顯示 `休` 與農曆節日標籤（小年夜／除夕／初一～初五）。
  - **單日臨時休假開關**：右側面板可隨時將任意一天設為「臨時休假」，不扣總體完成率且 **Streak 連續天數自動跳過休假日**；休假日若有額外打卡會計為「休假加分」。
- **三軌日常紀錄**
  - **每日打卡（Daily Habits）**：固定重複的習慣，支援新增、編輯、停用（保留歷史紀錄）與連續天數（Streak）計算。
  - **當日待辦（Daily To-Do）**：僅屬於特定日期的單次任務，不跨日順延，支援 `Enter` 快速新增、行內編輯與刪除復原（Toast Undo）。
  - **今日記事（Daily Journal）**：即時儲存當日發生的事與心得，月曆會以小筆記圖示標記有記事的日子。
- **寒假回顧與記事時間軸（Recap）**
  - 彙整有效打卡完成天數、總體完成率、休假加分次數、各習慣達成次數與最長連續天數。
  - 記事時間軸支援關鍵字搜尋、排序切換、一鍵跳轉回該日期，以及複製 Markdown 回顧。
- **桌機快捷鍵與一鍵回今天**
  - `←` / `→` 切換前一天／後一天、`T` 跳回今天、`N` 聚焦待辦輸入、`J` 聚焦今日記事、`R` 開啟寒假回顧。
- **全面自訂 UI 元件（禁用原生互動元件）**
  - 自訂 SVG 動畫核取方塊、Radix Dialog 居中遮罩彈窗、自訂淺色月曆 Date Picker、Radix Select 浮動選單與右上角自動消失 Toast。
- **本地優先儲存與雲端備份**
  - 即時寫入瀏覽器 `localStorage`，支援 JSON 匯出／匯入、Google Sheets + Apps Script（內建 `Code.gs` 範本）與 GitHub Gist 私人備份。

## 本地開發與驗證

```bash
npm install
npm run dev
npm run lint
npm run build
npm run test:e2e
```
