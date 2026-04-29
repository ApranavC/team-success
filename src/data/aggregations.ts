import { QUALITIES, type Quality, type Row, type Filters, type Measure, type Dim } from '../types'

export function getMeasureValue(row: Row, measure: Measure, qualities?: Set<Quality>): number {
  const q = !qualities || qualities.size === 0 ? null : qualities
  const sumOf = (counts: Row['pub']) =>
    q ? QUALITIES.reduce((s, k) => s + (q.has(k) ? counts[k] : 0), 0)
      : QUALITIES.reduce((s, k) => s + counts[k], 0)
  if (measure === 'publisher') return sumOf(row.pub)
  if (measure === 'viewer') return sumOf(row.view)
  return sumOf(row.pub) + sumOf(row.view)
}

function getQualityValue(row: Row, measure: Measure, quality: Quality): number {
  if (measure === 'publisher') return row.pub[quality]
  if (measure === 'viewer') return row.view[quality]
  return row.pub[quality] + row.view[quality]
}

export function applyFilters(rows: Row[], f: Filters): Row[] {
  const search = f.search.trim().toLowerCase()
  const [lo, hi] = f.monthRange ?? [null, null]
  return rows.filter(r => {
    if (f.tiers.size > 0 && !f.tiers.has(r.tier)) return false
    if (f.users.size > 0 && !f.users.has(r.email)) return false
    if (f.excludedUsers.size > 0 && f.excludedUsers.has(r.email)) return false
    if (lo && r.ym < lo) return false
    if (hi && r.ym > hi) return false
    if (search && !r.email.toLowerCase().includes(search)) return false
    return true
  })
}

function dimKey(row: Row, dim: Dim): string {
  if (dim === 'tier') return row.tier
  if (dim === 'month') return row.ym
  if (dim === 'user') return row.email
  return ''
}

export function groupBy(
  rows: Row[], dim: Dim, measure: Measure, qualities: Set<Quality>
): { key: string; value: number }[] {
  if (dim === 'quality') {
    const keys = qualities.size === 0 ? QUALITIES : QUALITIES.filter(q => qualities.has(q))
    return keys.map(q => ({
      key: q,
      value: rows.reduce((s, r) => s + getQualityValue(r, measure, q), 0),
    }))
  }
  const map = new Map<string, number>()
  for (const r of rows) {
    const k = dimKey(r, dim)
    map.set(k, (map.get(k) ?? 0) + getMeasureValue(r, measure, qualities))
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => ({ key, value }))
}

export type TopRow = { key: string; value: number; breakdown: Record<Quality, number> }
export function topN(
  rows: Row[], n: number, dim: Dim, measure: Measure, qualities: Set<Quality>
): TopRow[] {
  const groups = new Map<string, { value: number; breakdown: Record<Quality, number> }>()
  for (const r of rows) {
    const k = dimKey(r, dim)
    let g = groups.get(k)
    if (!g) {
      g = { value: 0, breakdown: { audio: 0, sd: 0, hd: 0, fullHd: 0, k2: 0, k2plus: 0 } }
      groups.set(k, g)
    }
    g.value += getMeasureValue(r, measure, qualities)
    for (const q of QUALITIES) {
      if (qualities.size === 0 || qualities.has(q)) g.breakdown[q] += getQualityValue(r, measure, q)
    }
  }
  return [...groups.entries()]
    .map(([key, v]) => ({ key, value: v.value, breakdown: v.breakdown }))
    .sort((a, b) => b.value - a.value)
    .slice(0, n)
}

export type Series = { key: string; points: { x: string; y: number }[] }
export function monthlyTrend(
  rows: Row[], seriesDim: Dim, measure: Measure, qualities: Set<Quality>
): Series[] {
  const allMonths = [...new Set(rows.map(r => r.ym))].sort()
  const bySeries = new Map<string, Map<string, number>>()
  for (const r of rows) {
    const k = dimKey(r, seriesDim)
    if (!bySeries.has(k)) bySeries.set(k, new Map())
    const m = bySeries.get(k)!
    m.set(r.ym, (m.get(r.ym) ?? 0) + getMeasureValue(r, measure, qualities))
  }
  return [...bySeries.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, m]) => ({
    key,
    points: allMonths.map(ym => ({ x: ym, y: m.get(ym) ?? 0 })),
  }))
}

export type HeatCell = { row: string; col: string; value: number }
export type HeatGrid = { rows: string[]; cols: string[]; cells: HeatCell[] }
export function heatmap(
  rows: Row[], rowDim: Dim, colDim: Dim, measure: Measure, qualities: Set<Quality>
): HeatGrid {
  const rowKeys = new Set<string>(), colKeys = new Set<string>()
  const map = new Map<string, number>()
  const cellKey = (r: string, c: string) => `${r}\x00${c}`
  for (const r of rows) {
    const rk = dimKey(r, rowDim), ck = dimKey(r, colDim)
    rowKeys.add(rk); colKeys.add(ck)
    const k = cellKey(rk, ck)
    map.set(k, (map.get(k) ?? 0) + getMeasureValue(r, measure, qualities))
  }
  const rowsSorted = [...rowKeys].sort()
  const colsSorted = [...colKeys].sort()
  const cells: HeatCell[] = []
  for (const rk of rowsSorted) for (const ck of colsSorted) {
    cells.push({ row: rk, col: ck, value: map.get(cellKey(rk, ck)) ?? 0 })
  }
  return { rows: rowsSorted, cols: colsSorted, cells }
}

export type Agg = 'sum' | 'avg'
export type PivotResult = {
  rowKeys: string[]
  colKeys: string[]
  values: Record<string, Record<string, number>>
  rowTotals: Record<string, number>
  colTotals: Record<string, number>
  grandTotal: number
}
export function pivot(
  rows: Row[], rowDims: Dim[], colDims: Dim[],
  measure: Measure | { kind: 'quality'; quality: Quality },
  agg: Agg, qualities: Set<Quality>
): PivotResult {
  const rowKeys = new Set<string>(), colKeys = new Set<string>()
  const sums = new Map<string, number>()
  const counts = new Map<string, number>()
  const cellK = (r: string, c: string) => `${r}\x00${c}`
  const keyFor = (r: Row, dims: Dim[]) =>
    dims.length === 0 ? '' : dims.map(d => dimKey(r, d)).join(' / ')

  const valueOf = (row: Row): number =>
    typeof measure === 'string'
      ? getMeasureValue(row, measure, qualities)
      : getQualityValue(row, 'total', measure.quality)

  for (const r of rows) {
    const rk = keyFor(r, rowDims), ck = keyFor(r, colDims)
    rowKeys.add(rk); colKeys.add(ck)
    const k = cellK(rk, ck)
    sums.set(k, (sums.get(k) ?? 0) + valueOf(r))
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }

  const rks = [...rowKeys].sort(), cks = [...colKeys].sort()
  const values: PivotResult['values'] = {}
  const rowTotals: Record<string, number> = {}
  const colTotals: Record<string, number> = {}
  let grand = 0
  for (const r of rks) {
    values[r] = {}
    let rowSum = 0
    for (const c of cks) {
      const k = cellK(r, c)
      const s = sums.get(k) ?? 0
      const n = counts.get(k) ?? 0
      const v = agg === 'avg' ? (n ? s / n : 0) : s
      values[r][c] = v
      rowSum += v
      colTotals[c] = (colTotals[c] ?? 0) + v
    }
    rowTotals[r] = rowSum
    grand += rowSum
  }
  return { rowKeys: rks, colKeys: cks, values, rowTotals, colTotals, grandTotal: grand }
}
