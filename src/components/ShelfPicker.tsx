import { X } from 'lucide-react'
import clsx from 'clsx'
import type { Dim } from '../types'

const ALL: Dim[] = ['tier', 'month', 'quality', 'user']
const LABEL: Record<Dim, string> = { tier: 'Tier', month: 'Month', quality: 'Quality', user: 'User (email)' }

export function ShelfPicker({
  label, value, onChange, max = 1,
}: { label: string; value: Dim[]; onChange: (next: Dim[]) => void; max?: number }) {
  const available = ALL.filter(d => !value.includes(d))
  return (
    <div className="rounded-lg border border-slate-200 dark:border-line bg-white dark:bg-bg-card p-3">
      <div className="text-xs uppercase tracking-wide text-slate-500 mb-2">{label}</div>
      <div className="flex flex-wrap gap-1.5 mb-2 min-h-[28px]">
        {value.map(d => (
          <span key={d} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-accent/15 text-accent text-xs">
            {LABEL[d]}
            <button onClick={() => onChange(value.filter(v => v !== d))}><X size={12} /></button>
          </span>
        ))}
        {value.length === 0 && <span className="text-xs text-slate-500">none</span>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {available.map(d => (
          <button key={d} disabled={value.length >= max}
            onClick={() => onChange([...value, d].slice(0, max))}
            className={clsx('px-2 py-0.5 rounded-md text-xs border',
              value.length >= max
                ? 'opacity-40 cursor-not-allowed border-slate-200 dark:border-line'
                : 'border-slate-200 dark:border-line hover:bg-slate-100 dark:hover:bg-bg-soft')}>
            + {LABEL[d]}
          </button>
        ))}
      </div>
    </div>
  )
}
