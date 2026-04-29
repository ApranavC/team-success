import { describe, it, expect } from 'vitest'
import {
  applyFilters, getMeasureValue, groupBy, topN,
  monthlyTrend, heatmap, pivot,
} from './aggregations'
import type { Row, Filters } from '../types'

const r = (over: Partial<Row>): Row => ({
  userId: 'u', email: 'e@x.com', tier: 'Free',
  year: 2025, month: 10, ym: '2025-10',
  pub: { audio: 0, sd: 0, hd: 0, fullHd: 0, k2: 0, k2plus: 0 },
  view: { audio: 0, sd: 0, hd: 0, fullHd: 0, k2: 0, k2plus: 0 },
  pubTotal: 0, viewTotal: 0, total: 0, ...over,
})

const rows: Row[] = [
  r({ userId: 'a', email: 'a@x.com', tier: 'Free', ym: '2025-10',
      pub: { audio: 10, sd: 20, hd: 0, fullHd: 0, k2: 0, k2plus: 0 }, pubTotal: 30, total: 30 }),
  r({ userId: 'b', email: 'b@x.com', tier: 'Enterprise', ym: '2025-10',
      pub: { audio: 0, sd: 0, hd: 100, fullHd: 0, k2: 0, k2plus: 0 }, pubTotal: 100, total: 100 }),
  r({ userId: 'c', email: 'c@x.com', tier: 'Free', ym: '2025-11',
      pub: { audio: 5, sd: 0, hd: 0, fullHd: 0, k2: 0, k2plus: 0 }, pubTotal: 5,
      view: { audio: 0, sd: 0, hd: 0, fullHd: 2, k2: 0, k2plus: 0 }, viewTotal: 2, total: 7 }),
]

const allFilters: Filters = { tiers: new Set(), qualities: new Set(), monthRange: null, search: '', users: new Set(), excludedUsers: new Set() }

describe('applyFilters', () => {
  it('returns all rows when filters empty', () => {
    expect(applyFilters(rows, allFilters)).toHaveLength(3)
  })
  it('filters by tier', () => {
    const out = applyFilters(rows, { ...allFilters, tiers: new Set(['Free']) })
    expect(out.map(x => x.userId)).toEqual(['a', 'c'])
  })
  it('filters by month range inclusive', () => {
    const out = applyFilters(rows, { ...allFilters, monthRange: ['2025-11', '2025-11'] })
    expect(out).toHaveLength(1)
    expect(out[0].userId).toBe('c')
  })
  it('filters by email substring case-insensitive', () => {
    const out = applyFilters(rows, { ...allFilters, search: 'B@X' })
    expect(out.map(x => x.userId)).toEqual(['b'])
  })
  it('filters by selected users (IN)', () => {
    const out = applyFilters(rows, { ...allFilters, users: new Set(['a@x.com', 'c@x.com']) })
    expect(out.map(x => x.userId)).toEqual(['a', 'c'])
  })
  it('users + search compose with AND', () => {
    const out = applyFilters(rows, {
      ...allFilters,
      users: new Set(['a@x.com', 'c@x.com']),
      search: 'c@',
    })
    expect(out.map(x => x.userId)).toEqual(['c'])
  })
  it('excludes users in excludedUsers set (NOT IN)', () => {
    const out = applyFilters(rows, { ...allFilters, excludedUsers: new Set(['b@x.com']) })
    expect(out.map(x => x.userId)).toEqual(['a', 'c'])
  })
  it('include and exclude compose (exclude wins on overlap)', () => {
    const out = applyFilters(rows, {
      ...allFilters,
      users: new Set(['a@x.com', 'b@x.com']),
      excludedUsers: new Set(['b@x.com']),
    })
    expect(out.map(x => x.userId)).toEqual(['a'])
  })
})

describe('getMeasureValue', () => {
  it('returns the right scalar for each measure', () => {
    const row = rows[2]
    expect(getMeasureValue(row, 'publisher')).toBe(5)
    expect(getMeasureValue(row, 'viewer')).toBe(2)
    expect(getMeasureValue(row, 'total')).toBe(7)
  })
  it('respects quality filter (sums only selected buckets)', () => {
    const row = rows[0]
    expect(getMeasureValue(row, 'publisher', new Set(['sd']))).toBe(20)
    expect(getMeasureValue(row, 'publisher', new Set(['audio', 'sd']))).toBe(30)
  })
})

describe('groupBy', () => {
  it('groups by tier and sums measure', () => {
    const out = groupBy(rows, 'tier', 'publisher', new Set())
    expect(out).toEqual(expect.arrayContaining([
      { key: 'Free', value: 35 },
      { key: 'Enterprise', value: 100 },
    ]))
  })
  it('groups by month with publisher measure', () => {
    const out = groupBy(rows, 'month', 'publisher', new Set())
    expect(out).toEqual([{ key: '2025-10', value: 130 }, { key: '2025-11', value: 5 }])
  })
})

describe('topN', () => {
  it('returns top N rows by measure with quality breakdown', () => {
    const out = topN(rows, 2, 'user', 'total', new Set())
    expect(out).toHaveLength(2)
    expect(out[0].key).toBe('b@x.com')
    expect(out[0].value).toBe(100)
    expect(out[0].breakdown.hd).toBe(100)
  })
})

describe('monthlyTrend', () => {
  it('produces one series per tier with values per ym', () => {
    const series = monthlyTrend(rows, 'tier', 'total', new Set())
    const free = series.find(s => s.key === 'Free')!
    expect(free.points).toEqual([{ x: '2025-10', y: 30 }, { x: '2025-11', y: 7 }])
  })
})

describe('heatmap', () => {
  it('builds a tier x month grid with sums', () => {
    const grid = heatmap(rows, 'tier', 'month', 'total', new Set())
    expect(grid.cols).toEqual(['2025-10', '2025-11'])
    const free = grid.cells.find(c => c.row === 'Free' && c.col === '2025-10')
    expect(free?.value).toBe(30)
  })
})

describe('pivot', () => {
  it('pivots tier on rows, month on cols, sum total', () => {
    const p = pivot(rows, ['tier'], ['month'], 'total', 'sum', new Set())
    expect(p.rowKeys).toContain('Free')
    expect(p.colKeys).toEqual(['2025-10', '2025-11'])
    const cell = p.values['Free']?.['2025-10']
    expect(cell).toBe(30)
    expect(p.rowTotals['Free']).toBe(37)
  })
})
