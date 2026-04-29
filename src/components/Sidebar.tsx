import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { useFilters } from '../state/FilterContext'
import { TIERS, QUALITIES, QUALITY_LABEL, type Tier, type Quality } from '../types'
import clsx from 'clsx'

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={clsx('px-2.5 py-1 rounded-md text-xs border transition-colors',
        active ? 'bg-accent text-white border-accent' :
        'border-slate-200 dark:border-line hover:bg-slate-100 dark:hover:bg-bg-card')}>
      {children}
    </button>
  )
}

type Mode = 'include' | 'exclude'

function UserPicker({
  mode, label, selected, all, onToggle, onClear,
}: {
  mode: Mode
  label: string
  selected: Set<string>
  all: string[]
  onToggle: (email: string) => void
  onClear: () => void
}) {
  const [query, setQuery] = useState('')
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q ? all.filter(e => e.toLowerCase().includes(q)) : all
    return list.slice(0, 50)
  }, [all, query])

  const tone = mode === 'include' ? 'accent' : 'red'
  const chipBg = mode === 'include' ? 'bg-accent/15 text-accent' : 'bg-red-500/15 text-red-400'
  const rowBg = mode === 'include' ? 'bg-accent/15 text-accent' : 'bg-red-500/15 text-red-400'
  const mark = mode === 'include' ? '✓ ' : '✗ '

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs uppercase tracking-wide text-slate-500">
          {label}{' '}
          {selected.size > 0 && (
            <span className={clsx(tone === 'accent' ? 'text-accent' : 'text-red-400')}>
              ({selected.size})
            </span>
          )}
        </h3>
        {selected.size > 0 && (
          <button onClick={onClear}
            className="text-[10px] text-slate-500 hover:text-accent">clear</button>
        )}
      </div>
      {selected.size > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {[...selected].map(email => (
            <span key={email}
              className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] max-w-full', chipBg)}>
              <span className="truncate">{email}</span>
              <button aria-label={`Remove ${email}`} onClick={() => onToggle(email)}><X size={10} /></button>
            </span>
          ))}
        </div>
      )}
      <input value={query} onChange={e => setQuery(e.target.value)}
        placeholder={`find user (${all.length} total)…`}
        className="w-full bg-white dark:bg-bg-card border border-slate-200 dark:border-line rounded-md px-2 py-1.5 text-sm mb-1" />
      <div className="max-h-48 overflow-auto rounded-md border border-slate-200 dark:border-line bg-white dark:bg-bg-card">
        {matches.length === 0 ? (
          <div className="text-[11px] text-slate-500 px-2 py-1.5">no matches</div>
        ) : matches.map(email => {
          const isSel = selected.has(email)
          return (
            <button key={email} onClick={() => onToggle(email)}
              className={clsx('w-full text-left px-2 py-1 text-[11px] truncate transition-colors',
                isSel ? rowBg : 'hover:bg-slate-100 dark:hover:bg-bg-soft')}>
              {isSel ? mark : '  '}{email}
            </button>
          )
        })}
        {!query && all.length > 50 && (
          <div className="text-[11px] text-slate-500 px-2 py-1.5 italic border-t border-slate-200 dark:border-line">
            showing first 50 — type to search
          </div>
        )}
      </div>
    </div>
  )
}

export function Sidebar() {
  const { filters, availableMonths, availableUsers, dispatch } = useFilters()
  const monthRange = filters.monthRange ?? (availableMonths.length
    ? [availableMonths[0], availableMonths[availableMonths.length - 1]] as [string, string]
    : null)

  return (
    <aside className="w-64 shrink-0 border-r border-slate-200 dark:border-line p-4 space-y-6 overflow-auto">
      <div>
        <h3 className="text-xs uppercase tracking-wide text-slate-500 mb-2">Account tier</h3>
        <div className="flex flex-wrap gap-1.5">
          {TIERS.map(t => (
            <Chip key={t} active={filters.tiers.has(t)} onClick={() => dispatch({ type: 'toggleTier', tier: t as Tier })}>
              {t}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs uppercase tracking-wide text-slate-500 mb-2">Quality buckets</h3>
        <div className="flex flex-wrap gap-1.5">
          {QUALITIES.map(q => (
            <Chip key={q} active={filters.qualities.has(q)} onClick={() => dispatch({ type: 'toggleQuality', quality: q as Quality })}>
              {QUALITY_LABEL[q]}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs uppercase tracking-wide text-slate-500 mb-2">Month range</h3>
        {availableMonths.length > 0 && monthRange ? (
          <div className="space-y-2">
            <select aria-label="From month"
              className="w-full bg-white dark:bg-bg-card border border-slate-200 dark:border-line rounded-md px-2 py-1 text-sm"
              value={monthRange[0]}
              onChange={e => dispatch({ type: 'setMonthRange', range: [e.target.value, monthRange[1]] })}>
              {availableMonths.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <div className="text-center text-xs text-slate-500">to</div>
            <select aria-label="To month"
              className="w-full bg-white dark:bg-bg-card border border-slate-200 dark:border-line rounded-md px-2 py-1 text-sm"
              value={monthRange[1]}
              onChange={e => dispatch({ type: 'setMonthRange', range: [monthRange[0], e.target.value] })}>
              {availableMonths.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        ) : <div className="text-xs text-slate-500">No data loaded</div>}
      </div>

      <div>
        <h3 className="text-xs uppercase tracking-wide text-slate-500 mb-2">Search email</h3>
        <input value={filters.search} onChange={e => dispatch({ type: 'setSearch', q: e.target.value })}
          placeholder="contains…"
          className="w-full bg-white dark:bg-bg-card border border-slate-200 dark:border-line rounded-md px-2 py-1.5 text-sm" />
      </div>

      <UserPicker mode="include" label="Include only users"
        selected={filters.users} all={availableUsers}
        onToggle={email => dispatch({ type: 'toggleUser', email })}
        onClear={() => dispatch({ type: 'clearUsers' })} />

      <UserPicker mode="exclude" label="Exclude users"
        selected={filters.excludedUsers} all={availableUsers}
        onToggle={email => dispatch({ type: 'toggleExcludedUser', email })}
        onClear={() => dispatch({ type: 'clearExcludedUsers' })} />

      <button onClick={() => dispatch({ type: 'reset' })}
        className="w-full text-xs px-2 py-1.5 rounded-md border border-slate-200 dark:border-line hover:bg-slate-100 dark:hover:bg-bg-card">
        Reset filters
      </button>
    </aside>
  )
}
