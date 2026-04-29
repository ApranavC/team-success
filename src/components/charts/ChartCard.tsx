import type { ReactNode } from 'react'
import clsx from 'clsx'

export function ChartCard({
  title, children, className, empty,
}: { title: string; children: ReactNode; className?: string; empty?: boolean }) {
  return (
    <section className={clsx('rounded-xl border border-slate-200 dark:border-line bg-white dark:bg-bg-card p-4 flex flex-col', className)}>
      <h3 className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-3">{title}</h3>
      <div className="flex-1 min-h-[220px] flex items-center justify-center">
        {empty ? <div className="text-xs text-slate-500">No data for current filters</div> : children}
      </div>
    </section>
  )
}

export const COLORS = ['#7c5cff', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#84cc16']
