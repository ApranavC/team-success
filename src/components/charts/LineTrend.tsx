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
