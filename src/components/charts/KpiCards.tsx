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
