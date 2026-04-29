import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import type { PivotResult } from '../data/aggregations'

type SortKey = { kind: 'row' } | { kind: 'col'; col: string } | { kind: 'total' }
type Sort = { key: SortKey; dir: 'asc' | 'desc' } | null

function sameKey(a: SortKey, b: SortKey): boolean {
  if (a.kind !== b.kind) return false
  if (a.kind === 'col' && b.kind === 'col') return a.col === b.col
  return true
}

export function PivotTable({ result }: { result: PivotResult }) {
  const { rowKeys, colKeys, values, rowTotals, colTotals, grandTotal } = result
  const [sort, setSort] = useState<Sort>(null)
  const fmt = (n: number) => Math.round(n).toLocaleString()

  function toggle(key: SortKey) {
    setSort(curr => {
      if (curr && sameKey(curr.key, key)) {
        if (curr.dir === 'asc') return { key, dir: 'desc' }
        return null
      }
      return { key, dir: key.kind === 'row' ? 'asc' : 'desc' }
    })
  }

  const sortedRowKeys = useMemo(() => {
    if (!sort) return rowKeys
    const arr = rowKeys.slice()
    const sign = sort.dir === 'asc' ? 1 : -1
    if (sort.key.kind === 'row') {
      arr.sort((a, b) => a.localeCompare(b) * sign)
    } else if (sort.key.kind === 'total') {
      arr.sort((a, b) => ((rowTotals[a] ?? 0) - (rowTotals[b] ?? 0)) * sign)
    } else {
      const c = sort.key.col
      arr.sort((a, b) => ((values[a]?.[c] ?? 0) - (values[b]?.[c] ?? 0)) * sign)
    }
    return arr
  }, [sort, rowKeys, rowTotals, values])

  function Indicator({ k }: { k: SortKey }) {
    if (!sort || !sameKey(sort.key, k)) {
      return <ArrowUpDown size={11} className="inline ml-1 opacity-30" />
    }
    return sort.dir === 'asc'
      ? <ArrowUp size={11} className="inline ml-1 text-accent" />
      : <ArrowDown size={11} className="inline ml-1 text-accent" />
  }

  const Th = ({
    align, k, children, className,
  }: { align: 'left' | 'right'; k: SortKey; children: React.ReactNode; className?: string }) => (
    <th className={`p-2 font-medium text-slate-500 ${align === 'right' ? 'text-right' : 'text-left'} ${className ?? ''}`}>
      <button onClick={() => toggle(k)}
        className={`inline-flex items-center select-none cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        <span>{children}</span>
        <Indicator k={k} />
      </button>
    </th>
  )

  return (
    <div className="overflow-auto rounded-lg border border-slate-200 dark:border-line">
      <table className="text-xs w-full">
        <thead className="bg-slate-50 dark:bg-bg-soft">
          <tr>
            <Th align="left" k={{ kind: 'row' }} className="sticky left-0 bg-inherit">Rows ↓ / Cols →</Th>
            {colKeys.map(c => (
              <Th key={c} align="right" k={{ kind: 'col', col: c }}>{c || '(all)'}</Th>
            ))}
            <Th align="right" k={{ kind: 'total' }} className="text-slate-700 dark:text-slate-200 font-semibold">Total</Th>
          </tr>
        </thead>
        <tbody>
          {sortedRowKeys.map(r => (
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
