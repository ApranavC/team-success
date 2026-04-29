# Usage Analytics Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Local browser-only BI tool for `master-usage.json` with a preset Dashboard tab and a flexible Explore (pivot) tab, both driven by global filters.

**Architecture:** Vite + React + TS SPA. Single normalized `Row[]` in memory, fed by a file picker (cached in `localStorage`). All aggregations are pure functions (TDD-tested with Vitest), invoked via `useMemo` from chart components. Recharts for visuals, TanStack Table for the pivot grid, Tailwind (class-based dark mode) for styling.

**Tech Stack:** Vite, React 18, TypeScript, Tailwind CSS, Recharts, @tanstack/react-table, lucide-react, Vitest, @testing-library/react.

---

## File Structure

```
jugad/
├── master-usage.json                     # untouched data
├── docs/superpowers/{specs,plans}/       # already exists
├── package.json, tsconfig.json, vite.config.ts, tailwind.config.ts, postcss.config.js, index.html
└── src/
    ├── main.tsx                           # ReactDOM root
    ├── App.tsx                            # tab shell + theme + filter provider
    ├── types.ts                           # Row, Tier, Quality, Filters, Measure, etc.
    ├── data/
    │   ├── loader.ts                      # parse + normalize + localStorage
    │   ├── loader.test.ts
    │   ├── aggregations.ts                # pure funcs
    │   └── aggregations.test.ts
    ├── state/FilterContext.tsx            # useReducer-based filter state
    ├── components/
    │   ├── TopBar.tsx
    │   ├── Sidebar.tsx                    # filter widgets (tier, month range, quality, search)
    │   ├── EmptyState.tsx
    │   ├── Dashboard.tsx                  # 8-tile grid
    │   ├── Explore.tsx                    # shelves + pivot + chart + CSV
    │   ├── PivotTable.tsx                 # TanStack wrapper
    │   ├── ShelfPicker.tsx                # dim/measure chip picker
    │   └── charts/
    │       ├── KpiCards.tsx
    │       ├── StackedBarTier.tsx
    │       ├── LineTrend.tsx
    │       ├── DonutChart.tsx
    │       ├── HorizontalBarTopUsers.tsx
    │       ├── GroupedBarPubViewer.tsx
    │       ├── HeatmapTierMonth.tsx
    │       └── ChartCard.tsx              # shared wrapper (title, empty, dark)
    └── styles/index.css
```

---

## Task 1: Scaffold Vite + React + TS + Tailwind + Vitest

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `tailwind.config.ts`, `postcss.config.js`, `index.html`, `src/main.tsx`, `src/styles/index.css`, `.gitignore`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "usage-analytics",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "recharts": "^2.13.3",
    "@tanstack/react-table": "^8.20.5",
    "lucide-react": "^0.460.0",
    "clsx": "^2.1.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.3",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.15",
    "typescript": "^5.6.3",
    "vite": "^5.4.11",
    "vitest": "^2.1.5",
    "@testing-library/react": "^16.0.1",
    "@testing-library/jest-dom": "^6.6.3",
    "jsdom": "^25.0.1"
  }
}
```

- [ ] **Step 2: Create `vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  },
})
```

- [ ] **Step 3: Create `tsconfig.json` and `tsconfig.node.json`**

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "isolatedModules": true,
    "resolveJsonModule": true,
    "types": ["vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

`tsconfig.node.json`:
```json
{
  "compilerOptions": {
    "composite": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 4: Create Tailwind config**

`tailwind.config.ts`:
```ts
import type { Config } from 'tailwindcss'
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: '#0b0d12', soft: '#11141b', card: '#161a23' },
        line: '#1f2330',
        accent: { DEFAULT: '#7c5cff', soft: '#5a44c7' },
      },
    },
  },
  plugins: [],
} satisfies Config
```

`postcss.config.js`:
```js
export default { plugins: { tailwindcss: {}, autoprefixer: {} } }
```

- [ ] **Step 5: Create `index.html`, `src/main.tsx`, `src/styles/index.css`, `src/test-setup.ts`, `.gitignore`**

`index.html`:
```html
<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Usage Analytics</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`src/main.tsx`:
```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>
)
```

`src/styles/index.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body, #root { height: 100%; }
body {
  @apply bg-white text-slate-900 dark:bg-bg dark:text-slate-100;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
```

`src/test-setup.ts`:
```ts
import '@testing-library/jest-dom'
```

`.gitignore`:
```
node_modules
dist
.DS_Store
*.local
```

- [ ] **Step 6: Install + verify dev server starts**

```bash
cd /Users/pranav/Desktop/jugad
npm install
npm run dev -- --host 127.0.0.1
```
Expected: server prints "Local: http://127.0.0.1:5173/" then Ctrl-C.

- [ ] **Step 7: Initialize git and commit scaffold**

```bash
git init
git add -A
git commit -m "chore: scaffold Vite + React + TS + Tailwind + Vitest"
```

---

## Task 2: Types and base App shell with theme + tab state

**Files:**
- Create: `src/types.ts`, `src/App.tsx`

- [ ] **Step 1: Write `src/types.ts`**

```ts
export const QUALITIES = ['audio', 'sd', 'hd', 'fullHd', 'k2', 'k2plus'] as const
export type Quality = typeof QUALITIES[number]

// Map between raw JSON keys and our internal keys
export const RAW_TO_QUALITY: Record<string, Quality> = {
  audio: 'audio', sd: 'sd', hd: 'hd',
  'full-hd': 'fullHd', '2k': 'k2', '2k-plus': 'k2plus',
}
export const QUALITY_LABEL: Record<Quality, string> = {
  audio: 'Audio', sd: 'SD', hd: 'HD', fullHd: 'Full HD', k2: '2K', k2plus: '2K+',
}

export const TIERS = ['Free', 'Pay-As-You-Go', 'Pay-As-You-Go-On-Demand', 'Enterprise'] as const
export type Tier = typeof TIERS[number]

export type QualityCounts = Record<Quality, number>

export type Row = {
  userId: string
  email: string
  tier: Tier
  year: number
  month: number
  ym: string             // "2025-10"
  pub: QualityCounts
  view: QualityCounts
  pubTotal: number
  viewTotal: number
  total: number          // pubTotal + viewTotal
}

export type Measure = 'publisher' | 'viewer' | 'total'

export type Filters = {
  tiers: Set<Tier>           // empty = all
  qualities: Set<Quality>    // empty = all
  monthRange: [string, string] | null  // ["2025-10","2026-01"], null = all
  search: string             // email contains
}

export type Dim = 'tier' | 'month' | 'quality' | 'user'
```

- [ ] **Step 2: Write `src/App.tsx` with empty shell**

```tsx
import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

type Tab = 'dashboard' | 'explore'

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const [dark, setDark] = useState(true)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return (
    <div className="min-h-full flex flex-col">
      <header className="flex items-center gap-4 px-6 py-3 border-b border-slate-200 dark:border-line">
        <h1 className="text-lg font-semibold">Usage Analytics</h1>
        <nav className="flex gap-1 ml-6">
          {(['dashboard','explore'] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-3 py-1 rounded-md text-sm capitalize ${tab===t ? 'bg-accent text-white' : 'hover:bg-slate-100 dark:hover:bg-bg-soft'}`}>
              {t}
            </button>
          ))}
        </nav>
        <div className="ml-auto">
          <button onClick={() => setDark(d => !d)} className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-bg-soft">
            {dark ? <Sun size={16}/> : <Moon size={16}/>}
          </button>
        </div>
      </header>
      <main className="flex-1 p-6">
        <div className="text-sm text-slate-500">Tab: {tab}</div>
      </main>
    </div>
  )
}
```

- [ ] **Step 3: Verify build + dev server**

```bash
npm run build
```
Expected: `dist/` produced, no TS errors.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add types and app shell with theme toggle"
```

---

## Task 3: Data loader with normalization (TDD)

**Files:**
- Create: `src/data/loader.ts`, `src/data/loader.test.ts`

- [ ] **Step 1: Write failing tests for `normalize()`**

`src/data/loader.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { normalize } from './loader'

const sample = [{
  usage: { audio: 10, sd: 20, hd: 0, 'full-hd': 5, '2k': 0, '2k-plus': 0 },
  realtimeViewerUsage: { audio: 0, sd: 1, hd: 0, 'full-hd': 0, '2k': 2, '2k-plus': 0 },
  totalUsage: 35,
  email: 'a@x.com',
  accountTier: 'Free',
  userId: { $oid: 'u1' },
  year: 2025, month: 10,
}]

describe('normalize', () => {
  it('maps raw quality keys to internal keys', () => {
    const [r] = normalize(sample as any)
    expect(r.pub).toEqual({ audio: 10, sd: 20, hd: 0, fullHd: 5, k2: 0, k2plus: 0 })
    expect(r.view).toEqual({ audio: 0, sd: 1, hd: 0, fullHd: 0, k2: 2, k2plus: 0 })
  })
  it('computes totals', () => {
    const [r] = normalize(sample as any)
    expect(r.pubTotal).toBe(35)
    expect(r.viewTotal).toBe(3)
    expect(r.total).toBe(38)
  })
  it('produces sortable ym', () => {
    const [r] = normalize(sample as any)
    expect(r.ym).toBe('2025-10')
  })
  it('extracts userId and tier', () => {
    const [r] = normalize(sample as any)
    expect(r.userId).toBe('u1')
    expect(r.tier).toBe('Free')
  })
  it('treats missing buckets as 0', () => {
    const partial = [{ ...sample[0], usage: { audio: 5 }, realtimeViewerUsage: {} }]
    const [r] = normalize(partial as any)
    expect(r.pub.sd).toBe(0)
    expect(r.viewTotal).toBe(0)
    expect(r.pubTotal).toBe(5)
  })
})
```

- [ ] **Step 2: Run test, expect fail**

```bash
npm test -- src/data/loader.test.ts
```
Expected: ERR_MODULE_NOT_FOUND or "normalize is not a function".

- [ ] **Step 3: Implement `loader.ts`**

```ts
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
```

- [ ] **Step 4: Run tests, expect pass**

```bash
npm test -- src/data/loader.test.ts
```
Expected: 5 passed.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add data loader with normalization and localStorage cache"
```

---

## Task 4: Aggregation functions (TDD)

**Files:**
- Create: `src/data/aggregations.ts`, `src/data/aggregations.test.ts`

- [ ] **Step 1: Write the failing test file**

`src/data/aggregations.test.ts`:
```ts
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

const allFilters: Filters = { tiers: new Set(), qualities: new Set(), monthRange: null, search: '' }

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
```

- [ ] **Step 2: Run tests, expect failure**

```bash
npm test -- src/data/aggregations.test.ts
```
Expected: cannot find module.

- [ ] **Step 3: Implement `aggregations.ts`**

```ts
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
  return '' // 'quality' is handled separately (one value expands into 6)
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
```

- [ ] **Step 4: Run all tests**

```bash
npm test
```
Expected: all green (5 loader + 11+ aggregation tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: pure aggregation functions with TDD coverage"
```

---

## Task 5: FilterContext

**Files:**
- Create: `src/state/FilterContext.tsx`

- [ ] **Step 1: Write the context module**

```tsx
import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react'
import type { Filters, Measure, Quality, Tier, Row } from '../types'
import { applyFilters } from '../data/aggregations'

type State = {
  rows: Row[] | null
  filters: Filters
  measure: Measure
}

type Action =
  | { type: 'setRows'; rows: Row[] | null }
  | { type: 'toggleTier'; tier: Tier }
  | { type: 'toggleQuality'; quality: Quality }
  | { type: 'setMonthRange'; range: [string, string] | null }
  | { type: 'setSearch'; q: string }
  | { type: 'setMeasure'; m: Measure }
  | { type: 'reset' }

const initial: State = {
  rows: null,
  filters: { tiers: new Set(), qualities: new Set(), monthRange: null, search: '' },
  measure: 'total',
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'setRows': return { ...s, rows: a.rows }
    case 'toggleTier': {
      const t = new Set(s.filters.tiers)
      t.has(a.tier) ? t.delete(a.tier) : t.add(a.tier)
      return { ...s, filters: { ...s.filters, tiers: t } }
    }
    case 'toggleQuality': {
      const q = new Set(s.filters.qualities)
      q.has(a.quality) ? q.delete(a.quality) : q.add(a.quality)
      return { ...s, filters: { ...s.filters, qualities: q } }
    }
    case 'setMonthRange': return { ...s, filters: { ...s.filters, monthRange: a.range } }
    case 'setSearch': return { ...s, filters: { ...s.filters, search: a.q } }
    case 'setMeasure': return { ...s, measure: a.m }
    case 'reset': return { ...s, filters: initial.filters }
  }
}

type Ctx = State & {
  filtered: Row[]
  dispatch: React.Dispatch<Action>
  availableMonths: string[]
}
const FilterCtx = createContext<Ctx | null>(null)

export function FilterProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial)
  const value = useMemo<Ctx>(() => {
    const filtered = state.rows ? applyFilters(state.rows, state.filters) : []
    const months = state.rows ? [...new Set(state.rows.map(r => r.ym))].sort() : []
    return { ...state, filtered, dispatch, availableMonths: months }
  }, [state])
  return <FilterCtx.Provider value={value}>{children}</FilterCtx.Provider>
}

export function useFilters(): Ctx {
  const ctx = useContext(FilterCtx)
  if (!ctx) throw new Error('useFilters must be used inside FilterProvider')
  return ctx
}
```

- [ ] **Step 2: Verify TS compiles**

```bash
npm run build
```
Expected: success.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: filter context with reducer and memoized filtered rows"
```

---

## Task 6: Empty state, top bar, sidebar wired into App

**Files:**
- Create: `src/components/EmptyState.tsx`, `src/components/TopBar.tsx`, `src/components/Sidebar.tsx`
- Modify: `src/App.tsx` (full rewrite)

- [ ] **Step 1: Create `EmptyState.tsx`**

```tsx
import { Upload } from 'lucide-react'
import { useRef } from 'react'
import { parseFile, saveCache } from '../data/loader'
import { useFilters } from '../state/FilterContext'

export function EmptyState() {
  const { dispatch } = useFilters()
  const ref = useRef<HTMLInputElement>(null)
  async function onFile(f?: File) {
    if (!f) return
    try {
      const rows = await parseFile(f)
      saveCache(rows)
      dispatch({ type: 'setRows', rows })
    } catch (e) {
      alert(`Could not parse JSON: ${(e as Error).message}`)
    }
  }
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="max-w-md text-center p-8 rounded-xl border border-slate-200 dark:border-line bg-white dark:bg-bg-card">
        <Upload className="mx-auto mb-4 text-accent" size={36} />
        <h2 className="text-xl font-semibold mb-2">Load your usage JSON</h2>
        <p className="text-sm text-slate-500 mb-6">
          Pick a JSON file shaped like <code>master-usage.json</code>. Stays in your browser — nothing uploaded.
        </p>
        <button onClick={() => ref.current?.click()}
          className="px-4 py-2 rounded-md bg-accent hover:bg-accent-soft text-white text-sm">
          Choose file
        </button>
        <input ref={ref} type="file" accept="application/json" hidden
          onChange={e => onFile(e.target.files?.[0])} />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `TopBar.tsx`**

```tsx
import { Moon, Sun, Upload, RefreshCw } from 'lucide-react'
import { useRef } from 'react'
import { useFilters } from '../state/FilterContext'
import { parseFile, saveCache, clearCache } from '../data/loader'
import type { Measure } from '../types'

type Tab = 'dashboard' | 'explore'
const MEASURES: { key: Measure; label: string }[] = [
  { key: 'publisher', label: 'Publisher' },
  { key: 'viewer', label: 'Viewer' },
  { key: 'total', label: 'Total' },
]

export function TopBar({
  tab, setTab, dark, setDark,
}: { tab: Tab; setTab: (t: Tab) => void; dark: boolean; setDark: (b: boolean) => void }) {
  const { rows, filtered, measure, dispatch } = useFilters()
  const fileRef = useRef<HTMLInputElement>(null)
  async function onFile(f?: File) {
    if (!f) return
    try {
      const r = await parseFile(f)
      saveCache(r)
      dispatch({ type: 'setRows', rows: r })
    } catch (e) { alert((e as Error).message) }
  }
  function reload() {
    clearCache()
    dispatch({ type: 'setRows', rows: null })
  }
  return (
    <header className="flex items-center gap-4 px-6 py-3 border-b border-slate-200 dark:border-line bg-white/60 dark:bg-bg-soft backdrop-blur">
      <h1 className="text-lg font-semibold tracking-tight">Usage Analytics</h1>
      <nav className="flex gap-1 ml-4">
        {(['dashboard', 'explore'] as Tab[]).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-md text-sm capitalize transition-colors ${
              tab === t ? 'bg-accent text-white' : 'hover:bg-slate-100 dark:hover:bg-bg-card'}`}>
            {t}
          </button>
        ))}
      </nav>
      {rows && (
        <div className="text-xs text-slate-500 ml-4">
          {filtered.length.toLocaleString()} of {rows.length.toLocaleString()} records
        </div>
      )}
      <div className="ml-auto flex items-center gap-2">
        {rows && (
          <div className="flex rounded-md overflow-hidden border border-slate-200 dark:border-line">
            {MEASURES.map(m => (
              <button key={m.key} onClick={() => dispatch({ type: 'setMeasure', m: m.key })}
                className={`px-3 py-1 text-xs ${measure === m.key ? 'bg-accent text-white' : 'hover:bg-slate-100 dark:hover:bg-bg-card'}`}>
                {m.label}
              </button>
            ))}
          </div>
        )}
        <button onClick={() => fileRef.current?.click()}
          className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-bg-card" title="Load JSON">
          <Upload size={16} />
        </button>
        {rows && (
          <button onClick={reload} className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-bg-card" title="Clear data">
            <RefreshCw size={16} />
          </button>
        )}
        <button onClick={() => setDark(!dark)} className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-bg-card" title="Theme">
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <input ref={fileRef} type="file" accept="application/json" hidden
          onChange={e => onFile(e.target.files?.[0])} />
      </div>
    </header>
  )
}
```

- [ ] **Step 3: Create `Sidebar.tsx`**

```tsx
import { useFilters } from '../state/FilterContext'
import { TIERS, QUALITIES, QUALITY_LABEL, type Tier, type Quality } from '../types'
import clsx from 'clsx'

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={clsx('px-2.5 py-1 rounded-md text-xs border transition-colors',
        active ? 'bg-accent text-white border-accent' :
        'border-slate-200 dark:border-line hover:bg-slate-100 dark:hover:bg-bg-card')}>
      {children}
    </button>
  )
}

export function Sidebar() {
  const { filters, availableMonths, dispatch } = useFilters()
  const monthRange = filters.monthRange ?? (availableMonths.length
    ? [availableMonths[0], availableMonths[availableMonths.length - 1]] as [string, string]
    : null)

  return (
    <aside className="w-64 shrink-0 border-r border-slate-200 dark:border-line p-4 space-y-6 overflow-auto">
      <div>
        <h3 className="text-xs uppercase tracking-wide text-slate-500 mb-2">Account tier</h3>
        <div className="flex flex-wrap gap-1.5">
          {TIERS.map(t => (
            <Chip key={t} active={filters.tiers.has(t)} onClick={() => dispatch({ type: 'toggleTier', tier: t as Tier })}>
              {t}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs uppercase tracking-wide text-slate-500 mb-2">Quality buckets</h3>
        <div className="flex flex-wrap gap-1.5">
          {QUALITIES.map(q => (
            <Chip key={q} active={filters.qualities.has(q)} onClick={() => dispatch({ type: 'toggleQuality', quality: q as Quality })}>
              {QUALITY_LABEL[q]}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs uppercase tracking-wide text-slate-500 mb-2">Month range</h3>
        {availableMonths.length > 0 && monthRange ? (
          <div className="space-y-2">
            <select className="w-full bg-white dark:bg-bg-card border border-slate-200 dark:border-line rounded-md px-2 py-1 text-sm"
              value={monthRange[0]}
              onChange={e => dispatch({ type: 'setMonthRange', range: [e.target.value, monthRange[1]] })}>
              {availableMonths.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <div className="text-center text-xs text-slate-500">to</div>
            <select className="w-full bg-white dark:bg-bg-card border border-slate-200 dark:border-line rounded-md px-2 py-1 text-sm"
              value={monthRange[1]}
              onChange={e => dispatch({ type: 'setMonthRange', range: [monthRange[0], e.target.value] })}>
              {availableMonths.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        ) : <div className="text-xs text-slate-500">No data loaded</div>}
      </div>

      <div>
        <h3 className="text-xs uppercase tracking-wide text-slate-500 mb-2">Search email</h3>
        <input value={filters.search} onChange={e => dispatch({ type: 'setSearch', q: e.target.value })}
          placeholder="contains…"
          className="w-full bg-white dark:bg-bg-card border border-slate-200 dark:border-line rounded-md px-2 py-1.5 text-sm" />
      </div>

      <button onClick={() => dispatch({ type: 'reset' })}
        className="w-full text-xs px-2 py-1.5 rounded-md border border-slate-200 dark:border-line hover:bg-slate-100 dark:hover:bg-bg-card">
        Reset filters
      </button>
    </aside>
  )
}
```

- [ ] **Step 4: Rewrite `src/App.tsx`**

```tsx
import { useEffect, useState } from 'react'
import { FilterProvider, useFilters } from './state/FilterContext'
import { TopBar } from './components/TopBar'
import { Sidebar } from './components/Sidebar'
import { EmptyState } from './components/EmptyState'
import { loadCache } from './data/loader'

type Tab = 'dashboard' | 'explore'

function Shell() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const [dark, setDark] = useState(true)
  const { rows, dispatch } = useFilters()

  useEffect(() => { document.documentElement.classList.toggle('dark', dark) }, [dark])
  useEffect(() => {
    const cached = loadCache()
    if (cached) dispatch({ type: 'setRows', rows: cached })
  }, [dispatch])

  return (
    <div className="min-h-full flex flex-col">
      <TopBar tab={tab} setTab={setTab} dark={dark} setDark={setDark} />
      {!rows ? <EmptyState /> : (
        <div className="flex-1 flex overflow-hidden">
          <Sidebar />
          <main className="flex-1 overflow-auto p-6">
            {tab === 'dashboard'
              ? <div className="text-sm text-slate-500">Dashboard tiles go here</div>
              : <div className="text-sm text-slate-500">Explore tab goes here</div>}
          </main>
        </div>
      )}
    </div>
  )
}

export default function App() {
  return <FilterProvider><Shell /></FilterProvider>
}
```

- [ ] **Step 5: Smoke-test in browser**

```bash
npm run dev -- --host 127.0.0.1
```
Open `http://127.0.0.1:5173`. Expected: empty state visible. Click "Choose file" → pick `master-usage.json` → sidebar appears with filters; record count shows "3,116 of 3,116". Toggle filters and watch count change. Refresh — data persists.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: top bar, sidebar filters, empty state, app shell wired"
```

---

## Task 7: Chart card primitive + KPI cards + Stacked bar (tier × quality)

**Files:**
- Create: `src/components/charts/ChartCard.tsx`, `KpiCards.tsx`, `StackedBarTier.tsx`

- [ ] **Step 1: `ChartCard.tsx` — shared wrapper**

```tsx
import type { ReactNode } from 'react'
import clsx from 'clsx'

export function ChartCard({
  title, children, className, empty,
}: { title: string; children: ReactNode; className?: string; empty?: boolean }) {
  return (
    <section className={clsx('rounded-xl border border-slate-200 dark:border-line bg-white dark:bg-bg-card p-4 flex flex-col', className)}>
      <h3 className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-3">{title}</h3>
      <div className="flex-1 min-h-[220px] flex items-center justify-center">
        {empty ? <div className="text-xs text-slate-500">No data for current filters</div> : children}
      </div>
    </section>
  )
}

export const COLORS = ['#7c5cff', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#84cc16']
```

- [ ] **Step 2: `KpiCards.tsx`**

```tsx
import { useMemo } from 'react'
import { useFilters } from '../../state/FilterContext'
import { getMeasureValue, groupBy } from '../../data/aggregations'

function fmt(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M'
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'k'
  return n.toLocaleString()
}

export function KpiCards() {
  const { filtered, measure, filters } = useFilters()
  const stats = useMemo(() => {
    const total = filtered.reduce((s, r) => s + getMeasureValue(r, measure, filters.qualities), 0)
    const users = new Set(filtered.map(r => r.userId)).size
    const tierGroup = groupBy(filtered, 'tier', measure, filters.qualities)
    const top = tierGroup.slice().sort((a, b) => b.value - a.value)[0]
    return {
      total, users,
      avg: users ? Math.round(total / users) : 0,
      topTier: top?.key ?? '—',
    }
  }, [filtered, measure, filters.qualities])

  const items = [
    { label: 'Total minutes', value: fmt(stats.total) },
    { label: 'Active users', value: fmt(stats.users) },
    { label: 'Avg per user', value: fmt(stats.avg) },
    { label: 'Top tier', value: stats.topTier },
  ]
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 col-span-full">
      {items.map(i => (
        <div key={i.label} className="rounded-xl border border-slate-200 dark:border-line bg-white dark:bg-bg-card p-4">
          <div className="text-xs uppercase tracking-wide text-slate-500">{i.label}</div>
          <div className="text-2xl font-semibold mt-1">{i.value}</div>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 3: `StackedBarTier.tsx` (tier × quality stacked)**

```tsx
import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, COLORS } from './ChartCard'
import { useFilters } from '../../state/FilterContext'
import { QUALITIES, QUALITY_LABEL } from '../../types'

export function StackedBarTier() {
  const { filtered, measure, filters } = useFilters()
  const data = useMemo(() => {
    const tiers = new Map<string, Record<string, number>>()
    for (const r of filtered) {
      let bucket = tiers.get(r.tier)
      if (!bucket) { bucket = { tier: r.tier as unknown as number } as any; tiers.set(r.tier, bucket) }
      for (const q of QUALITIES) {
        if (filters.qualities.size && !filters.qualities.has(q)) continue
        const v = measure === 'publisher' ? r.pub[q]
                : measure === 'viewer'   ? r.view[q]
                : r.pub[q] + r.view[q]
        bucket[q] = (bucket[q] ?? 0) + v
      }
    }
    return [...tiers.values()]
  }, [filtered, measure, filters.qualities])
  const visible = QUALITIES.filter(q => !filters.qualities.size || filters.qualities.has(q))
  return (
    <ChartCard title="Usage by Account Tier" className="lg:col-span-2" empty={data.length === 0}>
      <ResponsiveContainer>
        <BarChart data={data}>
          <CartesianGrid stroke="#1f2330" strokeDasharray="3 3" />
          <XAxis dataKey="tier" tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <Tooltip contentStyle={{ background: '#161a23', border: '1px solid #1f2330' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {visible.map((q, i) => (
            <Bar key={q} dataKey={q} stackId="q" name={QUALITY_LABEL[q]} fill={COLORS[i % COLORS.length]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
```

- [ ] **Step 4: Wire into a temporary Dashboard.tsx for visual smoke test**

`src/components/Dashboard.tsx`:
```tsx
import { KpiCards } from './charts/KpiCards'
import { StackedBarTier } from './charts/StackedBarTier'

export function Dashboard() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
      <KpiCards />
      <StackedBarTier />
    </div>
  )
}
```

Modify `src/App.tsx` to use it (replace the dashboard placeholder):
```tsx
import { Dashboard } from './components/Dashboard'
// ... in Shell, change tab === 'dashboard' branch:
{tab === 'dashboard' ? <Dashboard /> : <div className="text-sm text-slate-500">Explore tab goes here</div>}
```

- [ ] **Step 5: Visual smoke test**

`npm run dev -- --host 127.0.0.1`. Load `master-usage.json`. Expected: 4 KPI cards + tier stacked bar. Toggle a tier filter and bar redraws.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: chart card primitive, KPI row, tier stacked bar"
```

---

## Task 8: Remaining 6 dashboard tiles

**Files:**
- Create: `src/components/charts/{LineTrend,DonutChart,HorizontalBarTopUsers,GroupedBarPubViewer,HeatmapTierMonth}.tsx`
- Modify: `src/components/Dashboard.tsx`

- [ ] **Step 1: `LineTrend.tsx` (monthly trend, one line per tier)**

```tsx
import { useMemo } from 'react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, COLORS } from './ChartCard'
import { useFilters } from '../../state/FilterContext'
import { monthlyTrend } from '../../data/aggregations'

export function LineTrend() {
  const { filtered, measure, filters } = useFilters()
  const series = useMemo(() => monthlyTrend(filtered, 'tier', measure, filters.qualities), [filtered, measure, filters.qualities])
  const xs = series[0]?.points.map(p => p.x) ?? []
  const data = xs.map(x => {
    const row: Record<string, string | number> = { x }
    for (const s of series) row[s.key] = s.points.find(p => p.x === x)?.y ?? 0
    return row
  })
  return (
    <ChartCard title="Monthly Trend by Tier" className="lg:col-span-2" empty={data.length === 0}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid stroke="#1f2330" strokeDasharray="3 3" />
          <XAxis dataKey="x" tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <Tooltip contentStyle={{ background: '#161a23', border: '1px solid #1f2330' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {series.map((s, i) => (
            <Line key={s.key} type="monotone" dataKey={s.key} stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={{ r: 3 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
```

- [ ] **Step 2: `DonutChart.tsx` (reusable; used twice)**

```tsx
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { ChartCard, COLORS } from './ChartCard'

export function DonutChart({
  title, data, className,
}: { title: string; data: { key: string; value: number }[]; className?: string }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  return (
    <ChartCard title={title} className={className} empty={total === 0}>
      <ResponsiveContainer>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="key" innerRadius={50} outerRadius={80} paddingAngle={2}>
            {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Pie>
          <Tooltip contentStyle={{ background: '#161a23', border: '1px solid #1f2330' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
```

- [ ] **Step 3: `HorizontalBarTopUsers.tsx`**

```tsx
import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, COLORS } from './ChartCard'
import { useFilters } from '../../state/FilterContext'
import { topN } from '../../data/aggregations'
import { QUALITIES, QUALITY_LABEL } from '../../types'

export function HorizontalBarTopUsers() {
  const { filtered, measure, filters } = useFilters()
  const data = useMemo(() => {
    const top = topN(filtered, 20, 'user', measure, filters.qualities)
    return top.map(t => {
      const row: Record<string, string | number> = { user: t.key.length > 24 ? t.key.slice(0, 24) + '…' : t.key }
      for (const q of QUALITIES) row[q] = t.breakdown[q]
      return row
    })
  }, [filtered, measure, filters.qualities])
  const visible = QUALITIES.filter(q => !filters.qualities.size || filters.qualities.has(q))
  return (
    <ChartCard title="Top 20 Users" className="lg:col-span-2 lg:row-span-2" empty={data.length === 0}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 100 }}>
          <CartesianGrid stroke="#1f2330" strokeDasharray="3 3" />
          <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }} />
          <YAxis type="category" dataKey="user" tick={{ fill: '#94a3b8', fontSize: 10 }} width={180} />
          <Tooltip contentStyle={{ background: '#161a23', border: '1px solid #1f2330' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {visible.map((q, i) => (
            <Bar key={q} dataKey={q} stackId="q" name={QUALITY_LABEL[q]} fill={COLORS[i % COLORS.length]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
```

- [ ] **Step 4: `GroupedBarPubViewer.tsx`**

```tsx
import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, COLORS } from './ChartCard'
import { useFilters } from '../../state/FilterContext'
import { QUALITIES } from '../../types'

export function GroupedBarPubViewer() {
  const { filtered, filters } = useFilters()
  const data = useMemo(() => {
    const m = new Map<string, { tier: string; publisher: number; viewer: number }>()
    for (const r of filtered) {
      let g = m.get(r.tier)
      if (!g) { g = { tier: r.tier, publisher: 0, viewer: 0 }; m.set(r.tier, g) }
      for (const q of QUALITIES) {
        if (filters.qualities.size && !filters.qualities.has(q)) continue
        g.publisher += r.pub[q]
        g.viewer += r.view[q]
      }
    }
    return [...m.values()]
  }, [filtered, filters.qualities])
  return (
    <ChartCard title="Publisher vs Viewer" empty={data.length === 0}>
      <ResponsiveContainer>
        <BarChart data={data}>
          <CartesianGrid stroke="#1f2330" strokeDasharray="3 3" />
          <XAxis dataKey="tier" tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <Tooltip contentStyle={{ background: '#161a23', border: '1px solid #1f2330' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="publisher" fill={COLORS[0]} />
          <Bar dataKey="viewer" fill={COLORS[1]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
```

- [ ] **Step 5: `HeatmapTierMonth.tsx` (custom SVG-free CSS grid)**

```tsx
import { useMemo } from 'react'
import { ChartCard } from './ChartCard'
import { useFilters } from '../../state/FilterContext'
import { heatmap } from '../../data/aggregations'

function colorFor(value: number, max: number): string {
  if (max === 0) return 'rgba(124,92,255,0.05)'
  const t = Math.min(1, value / max)
  const a = 0.1 + 0.9 * t
  return `rgba(124,92,255,${a.toFixed(3)})`
}

export function HeatmapTierMonth() {
  const { filtered, measure, filters } = useFilters()
  const grid = useMemo(() => heatmap(filtered, 'tier', 'month', measure, filters.qualities), [filtered, measure, filters.qualities])
  const max = grid.cells.reduce((m, c) => Math.max(m, c.value), 0)
  return (
    <ChartCard title="Tier × Month Heatmap" className="lg:col-span-2" empty={grid.cells.length === 0}>
      <div className="w-full overflow-auto">
        <table className="text-xs border-collapse">
          <thead>
            <tr>
              <th className="p-2 text-left text-slate-500 font-normal"></th>
              {grid.cols.map(c => <th key={c} className="p-2 text-slate-500 font-normal">{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {grid.rows.map(r => (
              <tr key={r}>
                <td className="p-2 text-slate-400 font-medium whitespace-nowrap">{r}</td>
                {grid.cols.map(c => {
                  const cell = grid.cells.find(x => x.row === r && x.col === c)
                  const v = cell?.value ?? 0
                  return (
                    <td key={c} className="p-1">
                      <div className="rounded-md px-3 py-2 text-center font-mono text-slate-100"
                           style={{ background: colorFor(v, max) }}>
                        {v.toLocaleString()}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartCard>
  )
}
```

- [ ] **Step 6: Compose final `Dashboard.tsx`**

```tsx
import { useMemo } from 'react'
import { useFilters } from '../state/FilterContext'
import { groupBy } from '../data/aggregations'
import { QUALITY_LABEL } from '../types'
import { KpiCards } from './charts/KpiCards'
import { StackedBarTier } from './charts/StackedBarTier'
import { LineTrend } from './charts/LineTrend'
import { DonutChart } from './charts/DonutChart'
import { HorizontalBarTopUsers } from './charts/HorizontalBarTopUsers'
import { GroupedBarPubViewer } from './charts/GroupedBarPubViewer'
import { HeatmapTierMonth } from './charts/HeatmapTierMonth'

export function Dashboard() {
  const { filtered, measure, filters } = useFilters()
  const qualityMix = useMemo(
    () => groupBy(filtered, 'quality', measure, filters.qualities)
            .map(d => ({ key: QUALITY_LABEL[d.key as keyof typeof QUALITY_LABEL] ?? d.key, value: d.value })),
    [filtered, measure, filters.qualities],
  )
  const tierUsers = useMemo(() => {
    const m = new Map<string, Set<string>>()
    for (const r of filtered) {
      if (!m.has(r.tier)) m.set(r.tier, new Set())
      m.get(r.tier)!.add(r.userId)
    }
    return [...m.entries()].map(([key, set]) => ({ key, value: set.size }))
  }, [filtered])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 auto-rows-[300px] gap-4">
      <KpiCards />
      <StackedBarTier />
      <DonutChart title="Quality Mix" data={qualityMix} />
      <DonutChart title="Tier Composition (users)" data={tierUsers} />
      <LineTrend />
      <GroupedBarPubViewer />
      <HorizontalBarTopUsers />
      <HeatmapTierMonth />
    </div>
  )
}
```

- [ ] **Step 7: Visual smoke test all tiles**

`npm run dev -- --host 127.0.0.1`. Load JSON. Expected: all 8 tiles render. Toggle each filter and watch tiles update.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: complete dashboard tiles (line, donuts, top users, grouped bar, heatmap)"
```

---

## Task 9: Explore tab — shelves, pivot table, companion chart, CSV export

**Files:**
- Create: `src/components/Explore.tsx`, `src/components/PivotTable.tsx`, `src/components/ShelfPicker.tsx`
- Modify: `src/App.tsx` (use Explore in tab branch)

- [ ] **Step 1: `ShelfPicker.tsx`**

```tsx
import { X } from 'lucide-react'
import clsx from 'clsx'
import type { Dim } from '../types'

const ALL: Dim[] = ['tier', 'month', 'quality', 'user']
const LABEL: Record<Dim, string> = { tier: 'Tier', month: 'Month', quality: 'Quality', user: 'User (email)' }

export function ShelfPicker({
  label, value, onChange, max = 1,
}: { label: string; value: Dim[]; onChange: (next: Dim[]) => void; max?: number }) {
  const available = ALL.filter(d => !value.includes(d))
  return (
    <div className="rounded-lg border border-slate-200 dark:border-line bg-white dark:bg-bg-card p-3">
      <div className="text-xs uppercase tracking-wide text-slate-500 mb-2">{label}</div>
      <div className="flex flex-wrap gap-1.5 mb-2 min-h-[28px]">
        {value.map(d => (
          <span key={d} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-accent/15 text-accent text-xs">
            {LABEL[d]}
            <button onClick={() => onChange(value.filter(v => v !== d))}><X size={12} /></button>
          </span>
        ))}
        {value.length === 0 && <span className="text-xs text-slate-500">none</span>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {available.map(d => (
          <button key={d} disabled={value.length >= max}
            onClick={() => onChange([...value, d].slice(0, max))}
            className={clsx('px-2 py-0.5 rounded-md text-xs border',
              value.length >= max
                ? 'opacity-40 cursor-not-allowed border-slate-200 dark:border-line'
                : 'border-slate-200 dark:border-line hover:bg-slate-100 dark:hover:bg-bg-soft')}>
            + {LABEL[d]}
          </button>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: `PivotTable.tsx`**

```tsx
import type { PivotResult } from '../data/aggregations'

export function PivotTable({ result }: { result: PivotResult }) {
  const { rowKeys, colKeys, values, rowTotals, colTotals, grandTotal } = result
  const fmt = (n: number) => Math.round(n).toLocaleString()
  return (
    <div className="overflow-auto rounded-lg border border-slate-200 dark:border-line">
      <table className="text-xs w-full">
        <thead className="bg-slate-50 dark:bg-bg-soft">
          <tr>
            <th className="p-2 text-left font-medium text-slate-500 sticky left-0 bg-inherit">Rows ↓ / Cols →</th>
            {colKeys.map(c => <th key={c} className="p-2 text-right font-medium text-slate-500">{c || '(all)'}</th>)}
            <th className="p-2 text-right font-semibold text-slate-700 dark:text-slate-200">Total</th>
          </tr>
        </thead>
        <tbody>
          {rowKeys.map(r => (
            <tr key={r} className="border-t border-slate-200 dark:border-line">
              <td className="p-2 font-medium sticky left-0 bg-white dark:bg-bg-card">{r || '(all)'}</td>
              {colKeys.map(c => <td key={c} className="p-2 text-right font-mono">{fmt(values[r]?.[c] ?? 0)}</td>)}
              <td className="p-2 text-right font-mono font-semibold">{fmt(rowTotals[r] ?? 0)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-slate-300 dark:border-line bg-slate-50 dark:bg-bg-soft">
            <td className="p-2 font-semibold sticky left-0 bg-inherit">Total</td>
            {colKeys.map(c => <td key={c} className="p-2 text-right font-mono font-semibold">{fmt(colTotals[c] ?? 0)}</td>)}
            <td className="p-2 text-right font-mono font-bold">{fmt(grandTotal)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

export function pivotToCsv(p: PivotResult): string {
  const head = ['', ...p.colKeys, 'Total'].join(',')
  const body = p.rowKeys.map(r =>
    [r, ...p.colKeys.map(c => Math.round(p.values[r]?.[c] ?? 0)), Math.round(p.rowTotals[r] ?? 0)].join(',')
  )
  const foot = ['Total', ...p.colKeys.map(c => Math.round(p.colTotals[c] ?? 0)), Math.round(p.grandTotal)].join(',')
  return [head, ...body, foot].join('\n')
}
```

- [ ] **Step 3: `Explore.tsx`**

```tsx
import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { useFilters } from '../state/FilterContext'
import { pivot, type Agg } from '../data/aggregations'
import type { Dim, Measure, Quality } from '../types'
import { QUALITIES, QUALITY_LABEL } from '../types'
import { ShelfPicker } from './ShelfPicker'
import { PivotTable, pivotToCsv } from './PivotTable'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { COLORS } from './charts/ChartCard'

type MeasurePick =
  | { kind: 'measure'; m: Measure }
  | { kind: 'quality'; q: Quality }

export function Explore() {
  const { filtered, filters } = useFilters()
  const [rowDims, setRowDims] = useState<Dim[]>(['tier'])
  const [colDims, setColDims] = useState<Dim[]>(['month'])
  const [pick, setPick] = useState<MeasurePick>({ kind: 'measure', m: 'total' })
  const [agg, setAgg] = useState<Agg>('sum')

  const result = useMemo(
    () => pivot(filtered, rowDims, colDims,
      pick.kind === 'measure' ? pick.m : { kind: 'quality', quality: pick.q },
      agg, filters.qualities),
    [filtered, rowDims, colDims, pick, agg, filters.qualities],
  )

  function downloadCsv() {
    const blob = new Blob([pivotToCsv(result)], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'pivot.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  // chart selection
  const chart = useMemo(() => {
    const { rowKeys, colKeys, values } = result
    if (rowKeys.length === 0) return null
    if (colKeys.length <= 1) {
      const data = rowKeys.map(r => ({ key: r, value: values[r]?.[colKeys[0] ?? ''] ?? 0 }))
      return (
        <ResponsiveContainer>
          <BarChart data={data}>
            <CartesianGrid stroke="#1f2330" strokeDasharray="3 3" />
            <XAxis dataKey="key" tick={{ fill: '#94a3b8', fontSize: 11 }} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
            <Tooltip contentStyle={{ background: '#161a23', border: '1px solid #1f2330' }} />
            <Bar dataKey="value" fill={COLORS[0]} />
          </BarChart>
        </ResponsiveContainer>
      )
    }
    const isMonthCols = colDims[0] === 'month'
    const data = colKeys.map(c => {
      const row: Record<string, string | number> = { x: c }
      for (const r of rowKeys) row[r] = values[r]?.[c] ?? 0
      return row
    })
    if (isMonthCols) {
      return (
        <ResponsiveContainer>
          <LineChart data={data}>
            <CartesianGrid stroke="#1f2330" strokeDasharray="3 3" />
            <XAxis dataKey="x" tick={{ fill: '#94a3b8', fontSize: 11 }} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
            <Tooltip contentStyle={{ background: '#161a23', border: '1px solid #1f2330' }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {rowKeys.slice(0, 8).map((r, i) => (
              <Line key={r} type="monotone" dataKey={r} stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={{ r: 2 }} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )
    }
    return (
      <ResponsiveContainer>
        <BarChart data={data}>
          <CartesianGrid stroke="#1f2330" strokeDasharray="3 3" />
          <XAxis dataKey="x" tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <Tooltip contentStyle={{ background: '#161a23', border: '1px solid #1f2330' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {rowKeys.slice(0, 8).map((r, i) => (
            <Bar key={r} dataKey={r} fill={COLORS[i % COLORS.length]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    )
  }, [result, colDims])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ShelfPicker label="Rows" value={rowDims} onChange={setRowDims} max={1} />
        <ShelfPicker label="Columns" value={colDims} onChange={setColDims} max={1} />
        <div className="rounded-lg border border-slate-200 dark:border-line bg-white dark:bg-bg-card p-3 space-y-2">
          <div className="text-xs uppercase tracking-wide text-slate-500">Measure</div>
          <div className="flex gap-1.5 flex-wrap">
            {(['publisher', 'viewer', 'total'] as Measure[]).map(m => (
              <button key={m}
                onClick={() => setPick({ kind: 'measure', m })}
                className={`px-2 py-1 rounded-md text-xs border ${
                  pick.kind === 'measure' && pick.m === m
                    ? 'bg-accent text-white border-accent'
                    : 'border-slate-200 dark:border-line hover:bg-slate-100 dark:hover:bg-bg-soft'}`}>
                {m}
              </button>
            ))}
            {QUALITIES.map(q => (
              <button key={q}
                onClick={() => setPick({ kind: 'quality', q })}
                className={`px-2 py-1 rounded-md text-xs border ${
                  pick.kind === 'quality' && pick.q === q
                    ? 'bg-accent text-white border-accent'
                    : 'border-slate-200 dark:border-line hover:bg-slate-100 dark:hover:bg-bg-soft'}`}>
                {QUALITY_LABEL[q]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <span className="text-xs text-slate-500">Agg:</span>
            {(['sum', 'avg'] as Agg[]).map(a => (
              <button key={a} onClick={() => setAgg(a)}
                className={`px-2 py-0.5 rounded-md text-xs border ${
                  agg === a ? 'bg-accent text-white border-accent'
                    : 'border-slate-200 dark:border-line hover:bg-slate-100 dark:hover:bg-bg-soft'}`}>
                {a}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-line bg-white dark:bg-bg-card p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium">Pivot</h3>
          <button onClick={downloadCsv}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-line text-xs hover:bg-slate-100 dark:hover:bg-bg-soft">
            <Download size={12} /> Export CSV
          </button>
        </div>
        <PivotTable result={result} />
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-line bg-white dark:bg-bg-card p-4 h-[360px]">
        <h3 className="text-sm font-medium mb-3">Chart</h3>
        <div className="h-[300px]">{chart ?? <div className="text-xs text-slate-500">Pick at least one row dimension</div>}</div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Wire `Explore` into `App.tsx`**

In `Shell()`, replace the explore placeholder:
```tsx
import { Explore } from './components/Explore'
// …
{tab === 'dashboard' ? <Dashboard /> : <Explore />}
```

- [ ] **Step 5: Visual smoke test**

`npm run dev -- --host 127.0.0.1`. Load JSON. Switch to Explore. Default view: Tier × Month, sum total → table populates, line chart shows 4 lines. Try Rows=quality, Cols=tier. Try Measure=hd, Agg=avg. Click "Export CSV" → file downloads.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: explore tab with pivot, auto chart, CSV export"
```

---

## Task 10: Polish + final verification

**Files:**
- Modify: `src/styles/index.css`, `src/App.tsx`, any rough edges noticed during smoke test

- [ ] **Step 1: Polish CSS — add subtle scrollbar styling and selection color**

Append to `src/styles/index.css`:
```css
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-thumb { @apply bg-slate-300 dark:bg-line rounded-full; }
::-webkit-scrollbar-track { background: transparent; }
::selection { @apply bg-accent/40; }
```

- [ ] **Step 2: Run full test suite**

```bash
npm test
```
Expected: all green.

- [ ] **Step 3: Run production build**

```bash
npm run build
```
Expected: no TS errors, `dist/` produced.

- [ ] **Step 4: Final dev-server smoke pass (manual checklist)**

Run `npm run dev -- --host 127.0.0.1`, load JSON, then verify:
- Empty state shows when localStorage cleared
- All 4 KPI numbers populate
- All 8 dashboard tiles render with no console errors
- Each filter (tier chips, quality chips, month range, search) updates all tiles within ~100ms
- Measure toggle (Publisher/Viewer/Total) changes numbers
- Theme toggle flips dark/light, charts remain readable
- Explore: rows + cols + measure → pivot + chart render; CSV exports
- Refresh page → data + filters persist (filters persist via reducer init only — data via cache)

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "chore: polish styles and final verification"
```

---

## Self-Review Notes

**Spec coverage:** All 8 dashboard tiles (Task 8), filter sidebar (Task 6), explore pivot (Task 9), measure toggle (Task 6), file picker + cache (Task 3, 6), dark mode (Task 2, 6) — all mapped to tasks.

**Type consistency:** `Row`, `Filters`, `Measure`, `Dim`, `Quality`, `Tier`, `QualityCounts` defined once in Task 2's `types.ts` and used identically throughout. `pivot` measure parameter typed as `Measure | { kind: 'quality'; quality: Quality }` consistently in aggregations.ts (Task 4) and Explore.tsx (Task 9).

**Placeholder scan:** No TBDs, all code blocks complete, all commands explicit.

**Out-of-scope items** (intentionally deferred per spec): saving custom Explore views, drill-down click-to-filter, PNG/PDF export, multi-file merging.
