import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, COLORS } from './ChartCard'
import { useFilters } from '../../state/FilterContext'
import { QUALITIES, QUALITY_LABEL } from '../../types'

export function StackedBarTier() {
  const { filtered, measure, filters } = useFilters()
  const data = useMemo(() => {
    const tiers = new Map<string, Record<string, number | string>>()
    for (const r of filtered) {
      let bucket = tiers.get(r.tier)
      if (!bucket) { bucket = { tier: r.tier }; tiers.set(r.tier, bucket) }
      for (const q of QUALITIES) {
        if (filters.qualities.size && !filters.qualities.has(q)) continue
        const v = measure === 'publisher' ? r.pub[q]
                : measure === 'viewer'   ? r.view[q]
                : r.pub[q] + r.view[q]
        bucket[q] = ((bucket[q] as number) ?? 0) + v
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
