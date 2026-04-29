import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { useFilters } from '../state/FilterContext'
import { pivot, type Agg } from '../data/aggregations'
import type { Dim, Measure, Quality } from '../types'
import { QUALITIES, QUALITY_LABEL } from '../types'
import { ShelfPicker } from './ShelfPicker'
import { PivotTable, pivotToCsv } from './PivotTable'
import { downloadFile, timestamp } from '../data/export'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { COLORS } from './charts/ChartCard'

export function Explore() {
  const { filtered, filters, measure, dispatch } = useFilters()
  const [rowDims, setRowDims] = useState<Dim[]>(['tier'])
  const [colDims, setColDims] = useState<Dim[]>(['month'])
  const [qualityOverride, setQualityOverride] = useState<Quality | null>(null)
  const [agg, setAgg] = useState<Agg>('sum')

  const measureArg: Measure | { kind: 'quality'; quality: Quality } =
    qualityOverride ? { kind: 'quality', quality: qualityOverride } : measure

  const result = useMemo(
    () => pivot(filtered, rowDims, colDims, measureArg, agg, filters.qualities),
    [filtered, rowDims, colDims, measureArg, agg, filters.qualities],
  )

  function downloadCsv() {
    downloadFile(`pivot-${timestamp()}.csv`, pivotToCsv(result), 'text/csv')
  }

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
    const isMonthCols = colDims.includes('month')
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
        <ShelfPicker label="Rows" value={rowDims} onChange={setRowDims} max={4} />
        <ShelfPicker label="Columns" value={colDims} onChange={setColDims} max={4} />
        <div className="rounded-lg border border-slate-200 dark:border-line bg-white dark:bg-bg-card p-3 space-y-2">
          <div className="text-xs uppercase tracking-wide text-slate-500">Measure</div>
          <div className="flex gap-1.5 flex-wrap">
            {(['publisher', 'viewer', 'total'] as Measure[]).map(m => (
              <button key={m}
                onClick={() => { setQualityOverride(null); dispatch({ type: 'setMeasure', m }) }}
                className={`px-2 py-1 rounded-md text-xs border ${
                  !qualityOverride && measure === m
                    ? 'bg-accent text-white border-accent'
                    : 'border-slate-200 dark:border-line hover:bg-slate-100 dark:hover:bg-bg-soft'}`}>
                {m}
              </button>
            ))}
            <span className="self-center text-xs text-slate-500 px-1">or single quality:</span>
            {QUALITIES.map(q => (
              <button key={q}
                onClick={() => setQualityOverride(qualityOverride === q ? null : q)}
                className={`px-2 py-1 rounded-md text-xs border ${
                  qualityOverride === q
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
