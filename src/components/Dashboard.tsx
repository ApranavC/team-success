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
