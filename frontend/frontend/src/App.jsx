import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Loader2 } from 'lucide-react'
import Sidebar from './components/Sidebar'
import AllocationTable from './components/AllocationTable'
import AlertTable from './components/AlertTable'
import Dashboard from './components/Dashboard'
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

  const renderContent = () => {
    // 🟠 Handle Loading Status for Pre-loaded Tabs
    if (activeTab !== 'validation' && (loading || error)) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center bg-white/40 backdrop-blur-xl rounded-[2.5rem] border border-white/20 m-6 shadow-2xl">
          {loading ? (
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
              <p className="text-slate-500 font-medium animate-pulse">Loading Platform Data...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 max-w-md text-center">
              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center border border-red-100 mb-2">
                <AlertCircle className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 leading-tight">Sync Issue Detected</h2>
              <p className="text-slate-500 text-sm leading-relaxed">
                {error}. Please ensure supply chain CSVs exist in the public data folder.
              </p>
            </div>
          )}
        </div>
      );
    }

    // 🟢 Tab Routing
    switch (activeTab) {
      case 'validation':
        return (
          <DataValidationTab 
            validationState={validationState} 
            setValidationState={setValidationState} 
          />
        );
      case 'allocation':
        return <AllocationTable data={pivotData} />;
      case 'alerts':
        return <AlertTable data={dcFlatData} />;
      case 'dashboard':
        return <Dashboard data={dcFlatData} derived={derived} />;
      default:
        return null;
    }
  };

  return (
    <AlertProvider>
      <div className="min-h-screen flex bg-[#F8F9FA]">
        <Sidebar 
          activeTab={activeTab} 
          onTabChange={setActiveTab} 
          alertCount={derived?.totalAlerts || 0}
        />
        
        <main className="flex-1 h-screen overflow-hidden flex flex-col pl-[68px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="p-7 flex-1 flex flex-col min-h-0"
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </AlertProvider>
  )
}
