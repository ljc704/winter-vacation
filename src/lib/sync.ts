import { validateAndNormalizeData } from '@/lib/storage'
import type { WinterCheckData } from '@/types/wintercheck'

const GIST_FILENAME = 'wintercheck-backup.json'

export const GAS_TEMPLATE_CODE = `// Google Sheets + Google Apps Script (GAS) 同步範例
// 1. 新增一份 Google 試算表，建立名為 "WinterCheck" 的工作表
// 2. 點選「擴充功能」→「Apps Script」，貼上以下程式碼並儲存
// 3. 點選「部署」→「新增部署作業」→ 類型選擇「網頁應用程式」
//    執行身分：我 / 誰可以存取：所有人（或僅自己）
// 4. 複製產生的 Web App 網址貼回 WinterCheck 設定頁

const SHEET_NAME = 'WinterCheck';

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

function doGet() {
  const sheet = getSheet();
  const raw = sheet.getRange('A1').getValue();
  const output = raw ? String(raw) : JSON.stringify({ empty: true });
  return ContentService.createTextOutput(output)
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const payload = e.postData && e.postData.contents ? e.postData.contents : '{}';
  JSON.parse(payload); // 驗證 JSON 格式
  const sheet = getSheet();
  sheet.getRange('A1').setValue(payload);
  sheet.getRange('B1').setValue(new Date().toISOString());
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, updatedAt: new Date().toISOString() })
  ).setMimeType(ContentService.MimeType.JSON);
}`

export async function pushToGas(gasUrl: string, data: WinterCheckData): Promise<void> {
  const trimmed = gasUrl.trim()
  if (!trimmed) throw new Error('請先填寫 Google Apps Script Web App 網址')
  const res = await fetch(trimmed, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    throw new Error(`同步失敗（HTTP ${res.status}）`)
  }
}

export async function pullFromGas(gasUrl: string): Promise<WinterCheckData> {
  const trimmed = gasUrl.trim()
  if (!trimmed) throw new Error('請先填寫 Google Apps Script Web App 網址')
  const res = await fetch(trimmed, { method: 'GET' })
  if (!res.ok) {
    throw new Error(`拉取失敗（HTTP ${res.status}）`)
  }
  const raw = (await res.json()) as unknown
  if (raw && typeof raw === 'object' && 'empty' in (raw as Record<string, unknown>)) {
    throw new Error('雲端試算表目前尚無備份資料')
  }
  const normalized = validateAndNormalizeData(raw)
  if (!normalized) {
    throw new Error('雲端資料格式不符合 WinterCheck 規範')
  }
  return normalized
}

export async function pushToGist(
  token: string,
  gistId: string,
  data: WinterCheckData,
): Promise<{ gistId: string }> {
  const cleanToken = token.trim()
  if (!cleanToken) throw new Error('請先填寫 GitHub Personal Access Token（需含 gist 權限）')
  const cleanGistId = gistId.trim()
  const isUpdate = cleanGistId.length > 0
  const url = isUpdate
    ? `https://api.github.com/gists/${encodeURIComponent(cleanGistId)}`
    : 'https://api.github.com/gists'

  const res = await fetch(url, {
    method: isUpdate ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${cleanToken}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      description: 'WinterCheck 寒假打卡與待辦備份',
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(data, null, 2),
        },
      },
    }),
  })
  if (!res.ok) {
    throw new Error(`Gist 備份失敗（HTTP ${res.status}）`)
  }
  const body = (await res.json()) as { id?: string }
  if (!body.id) throw new Error('GitHub API 未回傳 Gist ID')
  return { gistId: body.id }
}

export async function pullFromGist(token: string, gistId: string): Promise<WinterCheckData> {
  const cleanToken = token.trim()
  const cleanGistId = gistId.trim()
  if (!cleanGistId) throw new Error('請先填寫要還原的 Gist ID')

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  }
  if (cleanToken) {
    headers.Authorization = `Bearer ${cleanToken}`
  }

  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(cleanGistId)}`, {
    method: 'GET',
    headers,
  })
  if (!res.ok) {
    throw new Error(`Gist 還原失敗（HTTP ${res.status}）`)
  }
  const body = (await res.json()) as {
    files?: Record<string, { content?: string }>
  }
  const file = body.files?.[GIST_FILENAME] ?? Object.values(body.files ?? {})[0]
  if (!file?.content) {
    throw new Error('該 Gist 中找不到備份檔案')
  }
  const normalized = validateAndNormalizeData(JSON.parse(file.content) as unknown)
  if (!normalized) {
    throw new Error('Gist 內容格式不符合 WinterCheck 規範')
  }
  return normalized
}
