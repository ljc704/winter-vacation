import { validateAndNormalizeData } from '@/lib/storage'
import type { WinterCheckData } from '@/types/wintercheck'

const GIST_FILENAME = 'wintercheck-backup.json'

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
