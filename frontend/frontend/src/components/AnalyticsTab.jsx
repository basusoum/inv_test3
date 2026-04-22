import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LayoutDashboard, Globe2, BarChart3, ChevronRight } from 'lucide-react'
import clsx from 'clsx'
import Dashboard from './Dashboard'
import NetworkMap from './NetworkMap'

export default function AnalyticsTab({ data, derived }) {
  const [view, setView] = useState('metrics') // 'metrics' or 'map'

  return (
    <div className="flex-1 flex flex-col min-h-0 p-4 bg-transparent">
      {/* Tab Switcher & Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-sm border border-blue-100">
            {view === 'metrics' ? <BarChart3 className="w-5 h-5" /> : <Globe2 className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="text-xl font-black text-[#0F172A] tracking-tight">Analytics Hub</h2>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
              {view === 'metrics' ? 'Performance Metrics & Intelligence' : 'Geographical Network Distribution'}
            </p>
          </div>
        </div>

        <div className="flex p-1 bg-slate-100 rounded-xl border border-slate-200 shadow-sm">
          <button
            onClick={() => setView('metrics')}
            className={clsx(
              'flex items-center gap-2 px-4 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-widest transition-all duration-200',
              view === 'metrics' ? 'bg-[#0F172A] text-white shadow-md' : 'text-slate-500 hover:text-slate-700'
            )}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Metrics
          </button>
          <button
            onClick={() => setView('map')}
            className={clsx(
              'flex items-center gap-2 px-4 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-widest transition-all duration-200',
              view === 'map' ? 'bg-[#0F172A] text-white shadow-md' : 'text-slate-500 hover:text-slate-700'
            )}
          >
            <Globe2 className="w-3.5 h-3.5" />
            Network Map
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 flex flex-col stagger stagger-2">
        <AnimatePresence mode="wait">
          {view === 'metrics' ? (
            <motion.div
              key="metrics"
              initial={{ opacity: 0, scale: 0.98, filter: 'blur(10px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.98, filter: 'blur(10px)' }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col min-h-0"
            >
              <Dashboard data={data} derived={derived} />
            </motion.div>
          ) : (
            <motion.div
              key="map"
              initial={{ opacity: 0, scale: 0.98, filter: 'blur(10px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.98, filter: 'blur(10px)' }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col min-h-0"
            >
              <NetworkMap data={data} derived={derived} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
