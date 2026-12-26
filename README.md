# WinterCheck — 寒假每日打卡與待辦管理

淺色簡約風（Light Mode）的桌機雙欄式寒假打卡與待辦網頁 App，以 **React + Vite + TypeScript + Tailwind CSS + Radix/shadcn-style UI + Lucide Icons** 建置，支援部署於 GitHub Pages。

## 主要功能

- **雙軌任務系統（無自動順延）**
  - **每日打卡（Daily Habits）**：固定重複的學習／生活習慣，支援新增、編輯、停用（保留歷史紀錄）與連續天數（Streak）計算。
  - **當日待辦（Daily To-Do）**：僅屬於特定日期的單次任務，支援 `Enter` 快速新增、行內編輯與刪除復原（Toast Undo）。
- **視覺化追蹤**
  - 頂部寒假進度／倒數與總體完成率。
  - 左側月曆總覽（約 58%）：高亮 1/11 起寒假區間、狀態燈號（全完成／部分完成／未開始）與迷你進度條。
  - 右側當日面板（約 42%）：即時進度條與微動畫勾選體驗。
- **全面自訂 UI 元件（禁用原生互動元件）**
  - 自訂 SVG 動畫核取方塊（Checkbox）
  - 自訂居中遮罩彈窗（Radix Dialog，取代 `alert`／`confirm`／`prompt`）
  - 自訂淺色日曆彈出選擇器（Date Picker，取代 `<input type="date">`）
  - 自訂浮動下拉選單（Radix Select）與右上角自動消失提示（Toast）
- **本地優先儲存與雲端備份**
  - 即時寫入瀏覽器 `localStorage`。
  - 支援一鍵 JSON 匯出／匯入（含格式驗證與預覽確認）。
  - 選用 **Google Sheets + Google Apps Script**（內建 `Code.gs` 範本）或 **GitHub Gist** 私人備份。

## 本地開發

```bash
npm install
npm run dev
```

## 建置與測試

```bash
npm run lint
npm run build
npm run test:e2e
```
