import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Sidebar from './components/Sidebar'
import DataValidationTab from './components/DataValidationTab'

const pageVariants = {
  initial: { opacity: 0, y: 14, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit:    { opacity: 0, y: -10, filter: 'blur(6px)' },
}

export default function App() {
  const [activeTab, setActiveTab] = useState('validation')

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
    <div className="min-h-screen flex bg-[#F8F9FA]">
      <Sidebar 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
      />
      
      <main className="flex-1 min-h-screen flex flex-col pl-[68px] relative">
        <div className="p-7 flex-1 relative">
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
              <DataValidationTab 
                validationState={validationState} 
                setValidationState={setValidationState} 
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  )
}
