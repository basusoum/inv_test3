import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle } from 'lucide-react'
import Sidebar from './components/Sidebar'
import AllocationTable from './components/AllocationTable'
import AlertTable from './components/AlertTable'
import Dashboard from './components/Dashboard'
import DataValidationTab from './components/DataValidationTab'
import useData from './hooks/useData'
import { AlertProvider } from './context/AlertContext'
import Auth from './components/Auth'
import Header from './components/Header'

const pageVariants = {
  initial: { opacity: 0, y: 14, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit:    { opacity: 0, y: -10, filter: 'blur(6px)' },
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [activeTab, setActiveTab] = useState('validation')
  const { pivotData, flatData, dcFlatData, derived, loading, error } = useData()

  if (!isAuthenticated) {
    return <Auth onAuthenticated={() => setIsAuthenticated(true)} />
  }

  return (
    <AlertProvider>
      {loading ? (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="font-display text-xl font-bold text-slate-900 mb-1 loading-text">BD Pulse</h2>
            <p className="text-[10px] text-slate-500 font-mono uppercase tracking-[0.22em] mb-7 loading-sub">
              Inventory Intelligence
            </p>
            <div className="w-32 h-px bg-slate-300 mx-auto overflow-hidden loading-sub">
              <div className="h-full bg-gold" style={{ width: '45%', animation: 'scan 1.8s ease-in-out infinite' }} />
            </div>
          </div>
        </div>
      ) : error ? (
        <div className="min-h-screen flex items-center justify-center p-8">
          <div className="glass p-8 max-w-lg text-center animate-fade-in">
            <div className="w-12 h-12 rounded-xl bg-coral/10 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6 text-coral" />
            </div>
            <h2 className="text-xl font-bold text-coral mb-2 font-display">Data Load Error</h2>
            <p className="text-slate-600 mb-5 text-sm">{error}</p>
            <div className="bg-slate-50 rounded-xl p-4 text-left border border-slate-200">
              <p className="text-xs text-slate-500 mb-3">Run these commands to set up:</p>
              <code className="text-xs text-gold font-mono block mb-1.5">cd pulse-dashboard</code>
              <code className="text-xs text-gold font-mono block mb-1.5">npm install</code>
              <code className="text-xs text-gold font-mono block mb-1.5">npm run setup</code>
              <code className="text-xs text-gold font-mono block">npm run dev</code>
            </div>
          </div>
        </div>
      ) : (
        <div className="min-h-screen flex">
          <Sidebar activeTab={activeTab} onTabChange={setActiveTab} alertCount={derived?.totalAlerts} />
          <main className="flex-1 ml-[68px] h-screen overflow-hidden flex flex-col relative" style={{ background: '#F8F9FA' }}>
            <Header userName="Anshita" onSignOut={() => setIsAuthenticated(false)} />
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="p-7 flex-1 flex flex-col min-h-0"
              >
                {activeTab === 'allocation' && <AllocationTable data={pivotData} />}
                {activeTab === 'alerts'     && <AlertTable data={dcFlatData} />}
                {activeTab === 'dashboard'  && <Dashboard data={dcFlatData} derived={derived} />}
                {activeTab === 'validation' && <DataValidationTab />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      )}
    </AlertProvider>
  )
}
