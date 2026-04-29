import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react'
import type { Filters, Measure, Quality, Tier, Row } from '../types'
import { applyFilters } from '../data/aggregations'

type State = {
  rows: Row[] | null
  filters: Filters
  measure: Measure
}

type Action =
  | { type: 'setRows'; rows: Row[] | null }
  | { type: 'toggleTier'; tier: Tier }
  | { type: 'toggleQuality'; quality: Quality }
  | { type: 'setMonthRange'; range: [string, string] | null }
  | { type: 'setSearch'; q: string }
  | { type: 'toggleUser'; email: string }
  | { type: 'clearUsers' }
  | { type: 'toggleExcludedUser'; email: string }
  | { type: 'clearExcludedUsers' }
  | { type: 'setMeasure'; m: Measure }
  | { type: 'reset' }

const initial: State = {
  rows: null,
  filters: { tiers: new Set(), qualities: new Set(), monthRange: null, search: '', users: new Set(), excludedUsers: new Set() },
  measure: 'total',
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'setRows': return { ...s, rows: a.rows }
    case 'toggleTier': {
      const t = new Set(s.filters.tiers)
      t.has(a.tier) ? t.delete(a.tier) : t.add(a.tier)
      return { ...s, filters: { ...s.filters, tiers: t } }
    }
    case 'toggleQuality': {
      const q = new Set(s.filters.qualities)
      q.has(a.quality) ? q.delete(a.quality) : q.add(a.quality)
      return { ...s, filters: { ...s.filters, qualities: q } }
    }
    case 'setMonthRange': return { ...s, filters: { ...s.filters, monthRange: a.range } }
    case 'setSearch': return { ...s, filters: { ...s.filters, search: a.q } }
    case 'toggleUser': {
      const u = new Set(s.filters.users)
      u.has(a.email) ? u.delete(a.email) : u.add(a.email)
      return { ...s, filters: { ...s.filters, users: u } }
    }
    case 'clearUsers': return { ...s, filters: { ...s.filters, users: new Set() } }
    case 'toggleExcludedUser': {
      const u = new Set(s.filters.excludedUsers)
      u.has(a.email) ? u.delete(a.email) : u.add(a.email)
      return { ...s, filters: { ...s.filters, excludedUsers: u } }
    }
    case 'clearExcludedUsers': return { ...s, filters: { ...s.filters, excludedUsers: new Set() } }
    case 'setMeasure': return { ...s, measure: a.m }
    case 'reset': return {
      ...s,
      filters: {
        tiers: new Set(), qualities: new Set(), monthRange: null,
        search: '', users: new Set(), excludedUsers: new Set(),
      },
    }
  }
}

type Ctx = State & {
  filtered: Row[]
  dispatch: React.Dispatch<Action>
  availableMonths: string[]
  availableUsers: string[]
}
const FilterCtx = createContext<Ctx | null>(null)

export function FilterProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial)
  const value = useMemo<Ctx>(() => {
    const filtered = state.rows ? applyFilters(state.rows, state.filters) : []
    const months = state.rows ? [...new Set(state.rows.map(r => r.ym))].sort() : []
    const users = state.rows ? [...new Set(state.rows.map(r => r.email))].sort() : []
    return { ...state, filtered, dispatch, availableMonths: months, availableUsers: users }
  }, [state])
  return <FilterCtx.Provider value={value}>{children}</FilterCtx.Provider>
}

export function useFilters(): Ctx {
  const ctx = useContext(FilterCtx)
  if (!ctx) throw new Error('useFilters must be used inside FilterProvider')
  return ctx
}
