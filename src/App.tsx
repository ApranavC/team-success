import { useEffect, useState } from 'react'
import { FilterProvider, useFilters } from './state/FilterContext'
import { TopBar } from './components/TopBar'
import { Sidebar } from './components/Sidebar'
import { EmptyState } from './components/EmptyState'
import { Dashboard } from './components/Dashboard'
import { Explore } from './components/Explore'
import { loadCache } from './data/loader'

type Tab = 'dashboard' | 'explore'

function Shell() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const [dark, setDark] = useState(true)
  const { rows, dispatch } = useFilters()

  useEffect(() => { document.documentElement.classList.toggle('dark', dark) }, [dark])
  useEffect(() => {
    const cached = loadCache()
    if (cached) dispatch({ type: 'setRows', rows: cached })
  }, [dispatch])

  return (
    <div className="min-h-full flex flex-col">
      <TopBar tab={tab} setTab={setTab} dark={dark} setDark={setDark} />
      {!rows ? <EmptyState /> : (
        <div className="flex-1 flex overflow-hidden">
          <Sidebar />
          <main className="flex-1 overflow-auto p-6">
            {tab === 'dashboard' ? <Dashboard /> : <Explore />}
          </main>
        </div>
      )}
    </div>
  )
}

export default function App() {
  return <FilterProvider><Shell /></FilterProvider>
}
