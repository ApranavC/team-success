import { QUALITIES, QUALITY_LABEL, type Row } from '../types'

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function csvCell(v: string | number): string {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function rowsToCsv(rows: Row[]): string {
  const header = [
    'email', 'userId', 'accountTier', 'year', 'month',
    ...QUALITIES.map(q => `pub_${QUALITY_LABEL[q]}`),
    ...QUALITIES.map(q => `view_${QUALITY_LABEL[q]}`),
    'publisherTotal', 'viewerTotal', 'grandTotal',
  ].join(',')
  const lines = rows.map(r => [
    csvCell(r.email), csvCell(r.userId), csvCell(r.tier),
    r.year, r.month,
    ...QUALITIES.map(q => r.pub[q]),
    ...QUALITIES.map(q => r.view[q]),
    r.pubTotal, r.viewTotal, r.total,
  ].join(','))
  return [header, ...lines].join('\n')
}

export function rowsToJson(rows: Row[]): string {
  return JSON.stringify(rows, null, 2)
}

export function timestamp(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`
}
