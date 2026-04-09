import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Loader2 } from 'lucide-react'
import Sidebar from './components/Sidebar'
import AllocationTable from './components/AllocationTable'
import AlertTable from './components/AlertTable'
import Dashboard from './components/Dashboard'
import AnalyticsTab from './components/AnalyticsTab'
import DataValidationTab from './components/DataValidationTab'
import useData from './hooks/useData'
import { AlertProvider } from './context/AlertContext'

const pageVariants = {
  initial: { opacity: 0, y: 14, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit:    { opacity: 0, y: -10, filter: 'blur(6px)' },
}

export default function App() {
  const [activeTab, setActiveTab] = useState('validation')
  const { pivotData, flatData, dcFlatData, derived, loading, error } = useData() 

  // 📝 Persisted state for Data Validation tab
  const [validationState, setValidationState] = useState({
    dataSource: 'file',
    file: null,
    dbConfig: {
      db_type: 'oracle', host: '', port: '', database: '', username: '', password: '', query: ''
    },
    result: null,
    error: null,
    connectionStatus: null,
    connectionMsg: ''
  });

  return (
    <AlertProvider>
      <div className="min-h-screen flex bg-[#F8F9FA]">
        <Sidebar 
          activeTab={activeTab} 
          onTabChange={setActiveTab} 
          alertCount={derived?.totalAlerts || 0}
        />
        
        <main className="flex-1 min-h-screen flex flex-col pl-[68px] relative">
          {/* 🟠 Global Platforms Loading/Error Overlay */}
          {(loading || error) && activeTab !== 'validation' && (
             <div className="absolute inset-0 z-[100] flex items-center justify-center bg-white/60 backdrop-blur-md">
                {loading ? (
                  <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
                    <p className="text-slate-500 font-medium animate-pulse">Syncing Platform Data...</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4 max-w-md text-center p-8 bg-white rounded-3xl shadow-2xl border border-red-100">
                    <AlertCircle className="w-10 h-10 text-red-500" />
                    <h2 className="text-xl font-bold text-slate-900">Sync Issue Detected</h2>
                    <p className="text-slate-500 text-sm leading-relaxed">{error}</p>
                  </div>
                )}
             </div>
          )}

          <div className="p-7 flex-1 relative overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="flex-1 flex flex-col h-full"
              >
                {activeTab === 'dashboard'  && <Dashboard data={flatData} derived={derived} />}
                {activeTab === 'alerts'     && <AlertTable alerts={pivotData} derived={derived} />}
                {activeTab === 'analytics'  && <AnalyticsTab data={flatData} />}
                {activeTab === 'allocation' && <AllocationTable data={pivotData} />}
                {activeTab === 'validation' && (
                  <DataValidationTab 
                    validationState={validationState} 
                    setValidationState={setValidationState} 
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </AlertProvider>
  )
}
