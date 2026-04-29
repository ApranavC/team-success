import { Moon, Sun, Upload, RefreshCw, Download } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useFilters } from '../state/FilterContext'
import { parseFile, saveCache, clearCache } from '../data/loader'
import { downloadFile, rowsToCsv, rowsToJson, timestamp } from '../data/export'
import type { Measure } from '../types'

type Tab = 'dashboard' | 'explore'
const MEASURES: { key: Measure; label: string }[] = [
  { key: 'publisher', label: 'Publisher' },
  { key: 'viewer', label: 'Viewer' },
  { key: 'total', label: 'Total' },
]

export function TopBar({
  tab, setTab, dark, setDark,
}: { tab: Tab; setTab: (t: Tab) => void; dark: boolean; setDark: (b: boolean) => void }) {
  const { rows, filtered, measure, dispatch } = useFilters()
  const fileRef = useRef<HTMLInputElement>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const exportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!exportOpen) return
    const onClick = (e: MouseEvent) => {
      if (!exportRef.current?.contains(e.target as Node)) setExportOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [exportOpen])

  async function onFile(f?: File) {
    if (!f) return
    try {
      const r = await parseFile(f)
      saveCache(r)
      dispatch({ type: 'setRows', rows: r })
    } catch (e) { alert((e as Error).message) }
  }
  function reload() {
    clearCache()
    dispatch({ type: 'setRows', rows: null })
  }
  function exportCsv() {
    downloadFile(`usage-filtered-${timestamp()}.csv`, rowsToCsv(filtered), 'text/csv')
    setExportOpen(false)
  }
  function exportJson() {
    downloadFile(`usage-filtered-${timestamp()}.json`, rowsToJson(filtered), 'application/json')
    setExportOpen(false)
  }
  return (
    <header className="flex items-center gap-4 px-6 py-3 border-b border-slate-200 dark:border-line bg-white/60 dark:bg-bg-soft backdrop-blur">
      <h1 className="text-lg font-semibold tracking-tight">Usage Analytics</h1>
      <nav className="flex gap-1 ml-4">
        {(['dashboard', 'explore'] as Tab[]).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-md text-sm capitalize transition-colors ${
              tab === t ? 'bg-accent text-white' : 'hover:bg-slate-100 dark:hover:bg-bg-card'}`}>
            {t}
          </button>
        ))}
      </nav>
      {rows && (
        <div className="text-xs text-slate-500 ml-4">
          {filtered.length.toLocaleString()} of {rows.length.toLocaleString()} records
        </div>
      )}
      <div className="ml-auto flex items-center gap-2">
        {rows && (
          <div className="flex rounded-md overflow-hidden border border-slate-200 dark:border-line">
            {MEASURES.map(m => (
              <button key={m.key} onClick={() => dispatch({ type: 'setMeasure', m: m.key })}
                className={`px-3 py-1 text-xs ${measure === m.key ? 'bg-accent text-white' : 'hover:bg-slate-100 dark:hover:bg-bg-card'}`}>
                {m.label}
              </button>
            ))}
          </div>
        )}
        {rows && (
          <div className="relative" ref={exportRef}>
            <button onClick={() => setExportOpen(o => !o)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-line text-xs hover:bg-slate-100 dark:hover:bg-bg-card disabled:opacity-40 disabled:cursor-not-allowed"
              title="Export filtered data">
              <Download size={13} /> Export <span className="text-slate-500">({filtered.length.toLocaleString()})</span>
            </button>
            {exportOpen && (
              <div className="absolute right-0 mt-1 w-44 rounded-md border border-slate-200 dark:border-line bg-white dark:bg-bg-card shadow-lg z-10 overflow-hidden">
                <button onClick={exportCsv}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-bg-soft">
                  Filtered rows → CSV
                </button>
                <button onClick={exportJson}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-bg-soft border-t border-slate-200 dark:border-line">
                  Filtered rows → JSON
                </button>
              </div>
            )}
          </div>
        )}
        <button onClick={() => fileRef.current?.click()}
          className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-bg-card" title="Load JSON">
          <Upload size={16} />
        </button>
        {rows && (
          <button onClick={reload} className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-bg-card" title="Clear data">
            <RefreshCw size={16} />
          </button>
        )}
        <button onClick={() => setDark(!dark)} className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-bg-card" title="Theme">
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <input ref={fileRef} type="file" accept="application/json" hidden
          onChange={e => onFile(e.target.files?.[0])} />
      </div>
    </header>
  )
}
