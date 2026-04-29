import { QUALITIES, RAW_TO_QUALITY, type Row, type Tier, type QualityCounts } from '../types'

const STORAGE_KEY = 'usage-analytics:rows'

type RawRecord = {
  usage?: Record<string, number>
  realtimeViewerUsage?: Record<string, number>
  totalUsage?: number
  email: string
  accountTier: Tier
  userId: { $oid: string } | string
  year: number
  month: number
}

function emptyCounts(): QualityCounts {
  return { audio: 0, sd: 0, hd: 0, fullHd: 0, k2: 0, k2plus: 0 }
}

function mapQualities(src: Record<string, number> | undefined): QualityCounts {
  const out = emptyCounts()
  if (!src) return out
  for (const [k, v] of Object.entries(src)) {
    const internal = RAW_TO_QUALITY[k]
    if (internal && typeof v === 'number') out[internal] = v
  }
  return out
}

function sumCounts(c: QualityCounts): number {
  return QUALITIES.reduce((s, q) => s + c[q], 0)
}

export function normalize(raw: RawRecord[]): Row[] {
  return raw.map(r => {
    const pub = mapQualities(r.usage)
    const view = mapQualities(r.realtimeViewerUsage)
    const pubTotal = typeof r.totalUsage === 'number' ? r.totalUsage : sumCounts(pub)
    const viewTotal = sumCounts(view)
    const userId = typeof r.userId === 'string' ? r.userId : r.userId.$oid
    const ym = `${r.year}-${String(r.month).padStart(2, '0')}`
    return {
      userId, email: r.email, tier: r.accountTier,
      year: r.year, month: r.month, ym,
      pub, view, pubTotal, viewTotal, total: pubTotal + viewTotal,
    }
  })
}

export async function parseFile(file: File): Promise<Row[]> {
  const text = await file.text()
  const json = JSON.parse(text)
  if (!Array.isArray(json)) throw new Error('JSON root must be an array')
  return normalize(json)
}

export function saveCache(rows: Row[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(rows)) }
  catch { /* quota exceeded — silently skip */ }
}

export function loadCache(): Row[] | null {
  const s = localStorage.getItem(STORAGE_KEY)
  if (!s) return null
  try { return JSON.parse(s) as Row[] } catch { return null }
}

export function clearCache(): void {
  localStorage.removeItem(STORAGE_KEY)
}
