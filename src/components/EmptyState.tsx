import { Upload } from 'lucide-react'
import { useRef } from 'react'
import { parseFile, saveCache } from '../data/loader'
import { useFilters } from '../state/FilterContext'

export function EmptyState() {
  const { dispatch } = useFilters()
  const ref = useRef<HTMLInputElement>(null)
  async function onFile(f?: File) {
    if (!f) return
    try {
      const rows = await parseFile(f)
      saveCache(rows)
      dispatch({ type: 'setRows', rows })
    } catch (e) {
      alert(`Could not parse JSON: ${(e as Error).message}`)
    }
  }
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="max-w-md text-center p-8 rounded-xl border border-slate-200 dark:border-line bg-white dark:bg-bg-card">
        <Upload className="mx-auto mb-4 text-accent" size={36} />
        <h2 className="text-xl font-semibold mb-2">Load your usage JSON</h2>
        <p className="text-sm text-slate-500 mb-6">
          Pick a JSON file shaped like <code>master-usage.json</code>. Stays in your browser — nothing uploaded.
        </p>
        <button onClick={() => ref.current?.click()}
          className="px-4 py-2 rounded-md bg-accent hover:bg-accent-soft text-white text-sm">
          Choose file
        </button>
        <input ref={ref} type="file" accept="application/json" hidden
          onChange={e => onFile(e.target.files?.[0])} />
      </div>
    </div>
  )
}
