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
