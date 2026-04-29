# Usage Analytics Dashboard — Design Spec

**Date:** 2026-04-29
**Owner:** rajan@videosdk.live
**Status:** Approved

## Goal

A local, browser-only BI tool for exploring product usage data from `master-usage.json`. Two modes: a polished preset **Dashboard** and a flexible **Explore** (pivot) tab. Powered by global filters that apply to both.

## Data shape

Source: `master-usage.json` — array of records, ~3,116 rows, ~1,612 unique users.

```ts
type Record = {
  usage: { audio, sd, hd, "full-hd", "2k", "2k-plus": number }   // publisher minutes
  realtimeViewerUsage: { ...same buckets }                       // viewer minutes
  totalUsage: number                                              // sum of usage buckets
  email: string
  accountTier: "Free" | "Pay-As-You-Go" | "Pay-As-You-Go-On-Demand" | "Enterprise"
  userId: { $oid: string }
  year: number
  month: number  // 1-12
}
```

**Normalized at load time** to a flat row:
```ts
type Row = {
  userId, email, tier, year, month,
  ym: "2025-10",                       // sortable string
  pub: { audio, sd, hd, fullHd, k2, k2plus },
  view: { ...same },
  pubTotal, viewTotal, total
}
```

## Stack

- **Vite + React 18 + TypeScript**
- **Tailwind CSS** (dark mode = `class` strategy, dark by default)
- **Recharts** for all charts
- **TanStack Table v8** for the pivot grid
- **Lucide-react** for icons
- No backend, no router (single page, tab state in component)

## UX

### Top bar
- App title: "Usage Analytics"
- Active record count (after filters): "Showing 1,847 of 3,116 records"
- **Measure toggle:** Publisher / Viewer / Total (controls which numbers feed into all tiles)
- **Load JSON** button (re-upload to swap data)
- Theme toggle (sun/moon)

### Left sidebar (sticky, collapsible)
Global filter state, applied to every tile in both tabs:
- **Account tier** — multi-select chips (Free, PAYG, PAYG-On-Demand, Enterprise)
- **Month range** — two-handle slider over available months (Oct 2025 → Jan 2026)
- **Quality buckets** — multi-select chips (audio, sd, hd, full-hd, 2k, 2k-plus); deselecting excludes those buckets from sums
- **User search** — text input, filters by email contains (case-insensitive)
- **Reset filters** button

### Tabs
1. **Dashboard** — preset tiles
2. **Explore** — pivot builder

## Dashboard tab — 8 tiles in a responsive grid

| # | Tile | Type | Description |
|---|------|------|-------------|
| 1 | KPI row | 4 cards | Total minutes, Active users, Avg per user, Top tier (by total) |
| 2 | Usage by Account Tier | Stacked bar | x = tier, stacks = quality buckets |
| 3 | Monthly Trend | Line | x = month, one line per tier, y = total minutes |
| 4 | Quality Mix | Donut | share of each quality across all visible records |
| 5 | Top 20 Users | Horizontal stacked bar | y = email (truncated), stacks = quality |
| 6 | Tier Composition | Donut | % of users in each tier |
| 7 | Publisher vs Viewer | Grouped bar | x = tier, two bars per group |
| 8 | Heatmap | Grid | rows = tier, cols = month, cell color = total minutes |

All tiles re-aggregate via `useMemo` keyed on `(filters, measure, rows)`.

## Explore tab — pivot builder

Three shelves at top:
- **Rows** — drop zone, accepts: `tier`, `month`, `quality`, `user`
- **Columns** — drop zone, same options
- **Measure** — single-select: `sum` or `avg` of (`publisher total`, `viewer total`, `grand total`, or any single quality bucket)

Below shelves:
- **Pivot table** (TanStack Table) with row/col grand totals
- **Companion chart** auto-selected:
  - 1 row dim, 0 col dim → bar
  - 1 row dim, 1 col dim where col = month → line (one per row)
  - 1 row dim, 1 col dim otherwise → grouped bar OR heatmap if both dims have >5 cardinality
  - 0 dims → single number card
- **Export CSV** button on the pivot table

Drag-and-drop is nice-to-have; click-to-add chips with an "x" to remove are sufficient and faster to build. Use chips.

## Data flow

```
File picker → JSON.parse → normalize() → Row[] (in memory + localStorage)
                                          ↓
                                  FilterContext (React context)
                                          ↓
              ┌───────────────────────────┼───────────────────────────┐
        Dashboard tiles              Explore pivot               Top bar counts
              └─ each calls aggregations.ts pure functions, memoized ─┘
```

`aggregations.ts` exports pure functions:
- `applyFilters(rows, filters): Row[]`
- `groupBy(rows, dim, measure): {key, value}[]`
- `pivot(rows, rowDims, colDims, measure): PivotResult`
- `topN(rows, n, dim, measure): {key, value, breakdown}[]`
- `heatmap(rows, rowDim, colDim, measure): Cell[][]`
- `monthlyTrend(rows, seriesDim, measure): Series[]`

All deterministic, easily unit-testable.

## File structure

```
jugad/
├── master-usage.json              # untouched
├── docs/superpowers/specs/        # this spec lives here
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── postcss.config.js
└── src/
    ├── main.tsx
    ├── App.tsx                    # tab shell + theme
    ├── types.ts
    ├── data/
    │   ├── loader.ts              # file picker, parse, normalize, cache
    │   └── aggregations.ts        # pure functions above
    ├── state/
    │   └── FilterContext.tsx      # filters + measure
    ├── components/
    │   ├── TopBar.tsx
    │   ├── Sidebar.tsx            # all filter widgets
    │   ├── Dashboard.tsx          # tile grid
    │   ├── Explore.tsx            # shelves + pivot + chart
    │   ├── PivotTable.tsx
    │   ├── EmptyState.tsx         # shown until JSON is loaded
    │   └── charts/
    │       ├── KpiCards.tsx
    │       ├── StackedBar.tsx
    │       ├── LineTrend.tsx
    │       ├── Donut.tsx
    │       ├── HorizontalBar.tsx
    │       ├── GroupedBar.tsx
    │       └── Heatmap.tsx
    └── styles/index.css
```

## Edge cases

- **No data loaded** → EmptyState component with file picker, friendly copy
- **Empty filter result** → each tile shows "No data for current filters"
- **Quality filter excludes all buckets** → numbers go to 0, no crash
- **Month range collapsed to single month** → line chart still renders (one point per series)
- **Top N where N > unique users** → just show what's available
- **Pivot with no row/col dims** → render as a single grand-total card

## Performance

3K rows × ~10 numeric fields = trivial. No virtualization or web worker needed. Hard cap at 100K rows would still be sub-100ms with simple `for` loops; `useMemo` cache handles the rest.

## Out of scope (intentionally)

- Saving/loading custom Explore views
- User accounts / sharing
- Real-time data refresh
- Drill-down from chart click → filter (could add later, not needed for v1)
- Export of dashboard as PDF/PNG (CSV export on pivot only)

## Run

```sh
npm install
npm run dev
# open http://localhost:5173, pick master-usage.json
```
