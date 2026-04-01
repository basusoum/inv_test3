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

const pageVariants = {
  initial: { opacity: 0, y: 14, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit:    { opacity: 0, y: -10, filter: 'blur(6px)' },
}

export default function App() {
  const [activeTab] = useState('validation')
  // const { pivotData, flatData, dcFlatData, derived, loading, error } = useData() 
  // 👆 Frozen to save quota/time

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
        {/* Sidebar frozen for now */}
        {/* <Sidebar activeTab={activeTab} /> */}
        
        <main className="flex-1 h-screen overflow-hidden flex flex-col">
          <div className="p-7 flex-1 flex flex-col min-h-0">
            <DataValidationTab 
              validationState={validationState} 
              setValidationState={setValidationState} 
            />
          </div>
        </main>
      </div>
    </AlertProvider>
  )
}
