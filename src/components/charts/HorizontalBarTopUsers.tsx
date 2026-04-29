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
