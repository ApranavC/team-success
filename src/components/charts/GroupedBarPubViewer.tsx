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
