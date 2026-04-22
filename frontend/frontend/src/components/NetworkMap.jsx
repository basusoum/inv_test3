import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Building2, Warehouse, ChevronRight, ChevronDown, X,
  AlertTriangle, CheckCircle, TrendingUp, ZoomIn, ZoomOut, RotateCcw, Calendar, Package, MapPin
} from 'lucide-react'
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  Line,
  ZoomableGroup
} from 'react-simple-maps'
import clsx from 'clsx'

// ≡ƒìÀ Dynamic Site Discovery Help
const getStatus = (endInv, safetyStock, maxStock) => {
  if (endInv < safetyStock) return 'shortage'
  if (endInv > maxStock)    return 'excess'
  return 'healthy'
}

const STATUS_META = {
  shortage: { label: 'Shortage', color: '#EF4444', light: 'rgba(239,68,68,0.15)',  icon: AlertTriangle, glow: 'rgba(239,68,68,0.4)',  cls: 'text-red-400'     },
  healthy:  { label: 'Healthy',  color: '#10B981', light: 'rgba(16,185,129,0.15)', icon: CheckCircle,   glow: 'rgba(16,185,129,0.4)', cls: 'text-emerald-400' },
  excess:   { label: 'Excess',   color: '#EF4444', light: 'rgba(239,68,68,0.15)',  icon: TrendingUp,    glow: 'rgba(239,68,68,0.4)', cls: 'text-red-400'      },
}

function SkuDropdown({ skuList, selectedSku, onSelectSku }) {
  const [isOpen, setIsOpen] = useState(false)
  const label = selectedSku === 'all' ? 'All SKUs' : selectedSku

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between bg-white border border-slate-200 hover:border-amber-400 px-3 py-2 rounded-xl transition-all shadow-sm"
      >
        <div className="flex items-center gap-2">
          <Package className="w-3.5 h-3.5 text-amber-500" />
          <span className="text-[10px] font-black text-slate-700 tracking-tight truncate max-w-[160px]">{label}</span>
        </div>
        <ChevronDown className={clsx("w-3.5 h-3.5 text-slate-400 transition-transform flex-shrink-0", isOpen && "rotate-180")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute left-0 right-0 top-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-50 max-h-[220px] overflow-y-auto custom-scrollbar"
            >
              <button
                onClick={() => { onSelectSku('all'); setIsOpen(false) }}
                className={clsx(
                  "w-full flex items-center gap-2 px-4 py-2.5 text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-colors border-b border-slate-50",
                  selectedSku === 'all' ? "text-amber-600 bg-amber-50 font-bold" : "text-slate-400"
                )}
              >
                <Package className="w-3.5 h-3.5 opacity-60" />
                <span>All SKUs</span>
                <span className="ml-auto text-[9px] font-mono opacity-40">{skuList.length} total</span>
              </button>
              {skuList.map((sku) => (
                <button
                  key={sku}
                  onClick={() => { onSelectSku(sku); setIsOpen(false) }}
                  className={clsx(
                    "w-full flex items-center gap-2 px-4 py-2.5 text-[10px] font-black hover:bg-slate-50 transition-colors border-b border-slate-50",
                    selectedSku === sku ? "text-amber-600 bg-amber-50" : "text-slate-500"
                  )}
                >
                  <div className={clsx("w-1.5 h-1.5 rounded-full flex-shrink-0", selectedSku === sku ? "bg-amber-500" : "bg-slate-200")} />
                  <span className="truncate">{sku}</span>
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

function DCDropdown({ dcList, selectedDC, onSelectDC, isFactory }) {
  const [isOpen, setIsOpen] = useState(false)
  const [pendingDC, setPendingDC] = useState(selectedDC)

  useEffect(() => {
    if (isOpen) setPendingDC(selectedDC)
  }, [isOpen, selectedDC])
  
  const isAllSelected = selectedDC === 'all'
  const selectedArray = Array.isArray(selectedDC) ? selectedDC : (isAllSelected ? [] : [selectedDC])
  
  const isPendingAll = pendingDC === 'all'
  const pendingArray = Array.isArray(pendingDC) ? pendingDC : (isPendingAll ? [] : [pendingDC])

  let label = 'All DCs'
  if (!isAllSelected) {
    if (selectedArray.length === 1) {
      const s = dcList.find(d => d.id === selectedArray[0])
      label = s ? `${s.id} – ${s.city}` : selectedArray[0]
    } else if (selectedArray.length > 1) {
      label = `${selectedArray.length} Selected`
    }
  }

  const handleToggle = (id) => {
    if (!isFactory) {
      onSelectDC(id)
      setIsOpen(false)
      return
    }
    if (id === 'all') {
      setPendingDC('all')
      return
    }
    let next
    if (isPendingAll) {
      next = [id]
    } else {
      next = pendingArray.includes(id)
        ? pendingArray.filter(x => x !== id)
        : [...pendingArray, id]
    }
    if (next.length === 0 || next.length === dcList.length) {
      setPendingDC('all')
    } else {
      setPendingDC(next)
    }
  }

  const handleApply = () => {
    onSelectDC(pendingDC)
    setIsOpen(false)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "w-full flex items-center justify-between bg-white border px-3 py-2 rounded-xl transition-all shadow-sm",
          !isAllSelected ? "border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.1)]" : "border-slate-200 hover:border-amber-400"
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className={clsx("w-3.5 h-3.5 flex-shrink-0", !isAllSelected ? "text-amber-500" : "text-slate-400")} />
          <span className={clsx("text-[10px] font-black tracking-tight truncate", !isAllSelected ? "text-[#0F172A]" : "text-slate-500 uppercase tracking-widest")}>
            {label}
          </span>
        </div>
        <ChevronDown className={clsx("w-3.5 h-3.5 text-slate-400 transition-transform flex-shrink-0", isOpen && "rotate-180")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute left-0 right-0 top-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-50 flex flex-col"
            >
              <div className="max-h-[250px] overflow-y-auto custom-scrollbar">
                <button
                  onClick={() => handleToggle('all')}
                  className={clsx(
                    "w-full flex items-center gap-2 px-4 py-3 text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-colors border-b border-slate-50",
                    isPendingAll ? "text-amber-600 bg-amber-50" : "text-slate-500"
                  )}
                >
                  <div className={clsx("w-4 h-4 rounded-md border flex items-center justify-center transition-colors", isPendingAll ? "bg-amber-500 border-amber-500" : "border-slate-300")}>
                    {isPendingAll && <CheckCircle className="w-3 h-3 text-white" />}
                  </div>
                  <span>All DCs</span>
                </button>
                
                {dcList.map((dc) => {
                  const isSelected = pendingArray.includes(dc.id)
                  return (
                    <button
                      key={dc.id}
                      onClick={() => handleToggle(dc.id)}
                      className={clsx(
                        "w-full flex items-center gap-2 px-4 py-2.5 text-[10px] font-black hover:bg-slate-50 transition-colors border-b border-slate-50",
                        isSelected ? "text-amber-600 bg-amber-50" : "text-slate-500"
                      )}
                    >
                      <div className={clsx(
                        "w-4 h-4 rounded-md border flex items-center justify-center transition-colors flex-shrink-0",
                        isSelected ? "bg-amber-500 border-amber-500" : "border-slate-300"
                      )}>
                        {isSelected && <CheckCircle className="w-3 h-3 text-white" />}
                      </div>
                      <span className="font-black">{dc.id}</span>
                      <span className="text-slate-400 truncate text-[9px] font-bold uppercase ml-auto">{dc.city}</span>
                    </button>
                  )
                })}
              </div>

              {isFactory && (
                <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-between items-center gap-3">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">
                    {isPendingAll ? "All selected" : `${pendingArray.length} selected`}
                  </span>
                  <button
                    onClick={handleApply}
                    className="px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-md active:scale-95"
                  >
                    Apply selection
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

function SelectionCard({ node, activeWeek, allWeeks, onSelectWeek, onClose, skuList, selectedSku, onSelectSku, selectedDC, onSelectDC, dcSites, onSwitchNode }) {
  const isFactory = node.type === 'Factory'
  const [isOpen, setIsOpen] = useState(false)
  const dateStr = activeWeek?.weekDate || `Week ${activeWeek?.weekIndex}`

  return (
    <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-slate-100 p-3 space-y-3 shadow-xl">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center border flex-shrink-0", isFactory ? "bg-amber-50 border-amber-100" : "bg-blue-50 border-blue-100")}>
            {isFactory ? <Building2 className="w-5 h-5 text-amber-500" /> : <Warehouse className="w-5 h-5 text-blue-500" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-black text-[#0F172A] tracking-tight leading-none truncate">{node.label || node.city}</h3>
              <button
                onClick={onClose}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-rose-500 transition-all transform active:scale-95"
                title="Clear Selection"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1.5 mt-1.5">
              <span className={clsx("px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest border", isFactory ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-blue-100 text-blue-700 border-blue-200")}>
                {node.type}
              </span>
              <div 
                className="flex items-center gap-1 group cursor-pointer" 
                onClick={onClose}
                title="Clear Selection"
              >
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest group-hover:text-blue-500 transition-colors">{node.id}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <DCDropdown 
            dcList={dcSites} 
            selectedDC={isFactory ? selectedDC : node.id} 
            onSelectDC={isFactory ? onSelectDC : onSwitchNode} 
            isFactory={isFactory}
          />
        </div>
        {(isFactory ? selectedDC !== 'all' : true) && (
          <button
            onClick={() => isFactory ? onSelectDC('all') : onClose()}
            className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 hover:border-rose-400 rounded-xl transition-all text-slate-400 hover:text-rose-500 group shadow-sm"
            title="Clear Selection"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex gap-2">
        <div className="flex-1 min-w-0">
          <SkuDropdown skuList={skuList} selectedSku={selectedSku} onSelectSku={onSelectSku} />
        </div>

        <div className="flex-1 min-w-0 relative">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="w-full flex items-center justify-between bg-white border border-slate-200 hover:border-amber-400 px-3 py-2 rounded-xl transition-all shadow-sm"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span className="text-[10px] font-black text-slate-700 tracking-tight truncate">{dateStr}</span>
            </div>
            <ChevronDown className={clsx("w-3.5 h-3.5 text-slate-400 transition-transform flex-shrink-0", isOpen && "rotate-180")} />
          </button>

          <AnimatePresence>
            {isOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute left-0 right-0 top-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-50 max-h-[200px] overflow-y-auto custom-scrollbar"
                >
                  {allWeeks.map((wk) => (
                    <button
                      key={wk.weekIndex}
                      onClick={() => { onSelectWeek(wk.weekIndex); setIsOpen(false) }}
                      className={clsx(
                        "w-full flex items-center justify-between px-4 py-2.5 text-[10px] font-black hover:bg-slate-50 transition-colors border-b border-slate-50",
                        wk.weekIndex === activeWeek?.weekIndex ? "text-blue-600 bg-blue-50" : "text-slate-500"
                      )}
                    >
                      <span>{wk.weekDate}</span>
                      <span className="text-[9px] font-mono opacity-40 uppercase tracking-widest ml-auto">Wk {wk.weekIndex}</span>
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

function NodeDetailPane({ node, weekData, activeWeekIndex, onClose, allWeeks, onSelectWeek, skuList, selectedSku, onSelectSku, selectedDC, onSelectDC, dcSites, onSwitchNode }) {
  const wk = weekData.find(w => w.weekIndex === activeWeekIndex) || weekData[0]
  const activeWeek = allWeeks.find(w => w.weekIndex === activeWeekIndex)

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50/50 p-2.5 space-y-2.5">
      <div className="flex-shrink-0">
        <SelectionCard
          node={node}
          activeWeek={activeWeek}
          allWeeks={allWeeks}
          onSelectWeek={onSelectWeek}
          onClose={onClose}
          skuList={skuList}
          selectedSku={selectedSku}
          onSelectSku={onSelectSku}
          selectedDC={selectedDC}
          onSelectDC={onSelectDC}
          dcSites={dcSites}
          onSwitchNode={onSwitchNode}
        />
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 -mr-1 space-y-2.5">
        {wk && (
          <>
            <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-slate-100 p-3 space-y-2 shadow-sm">
               <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-50">
                  <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                  <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Pipeline Status</h4>
               </div>
               <div className="space-y-1.5">
                 {[
                   { label: 'Planned Prod', val: wk.plannedProd, color: 'text-amber-600' },
                   { label: 'Confirm Prod', val: wk.confirmProd, color: 'text-[#0F172A]' },
                 ].map((item, i) => (
                   <div key={i} className="flex justify-between items-center group">
                     <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tight group-hover:text-[#0F172A] transition-colors">{item.label}</span>
                     <span className={clsx("font-mono text-[10px] font-black", item.color)}>
                       {Math.round(item.val).toLocaleString()}
                     </span>
                   </div>
                 ))}
               </div>
            </div>

            <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-slate-100 p-3 space-y-3 shadow-sm">
              <div className="space-y-2">
                {[
                  { label: 'End Inventory', val: wk.endInv, color: 'text-[#0F172A]', bold: true },
                  { label: 'Safety Stock', val: wk.safetyStock, color: 'text-slate-500' },
                  { label: 'Max Stock', val: wk.maxStock, color: 'text-slate-500' },
                  { label: 'Demand', val: wk.demand, color: 'text-[#0F172A]' },
                  { label: 'Supply', val: wk.supply, color: 'text-[#0F172A]' },
                  { label: 'Shortage', val: wk.shortage, color: wk.shortage > 0 ? 'text-rose-500' : 'text-slate-300' },
                  { label: 'Excess', val: wk.excess, color: wk.excess > 0 ? 'text-amber-500' : 'text-slate-300' },
                ].map((item, i) => (
                  <div key={i} className="flex justify-between items-center group">
                    <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tight group-hover:text-[#0F172A] transition-colors">{item.label}</span>
                    <span className={clsx("font-mono text-[10px] font-black", item.color, item.bold && "underline decoration-slate-200 underline-offset-2")}>
                      {item.val != null ? Math.round(item.val).toLocaleString() : '—'}
                    </span>
                  </div>
                ))}

                <div className="h-px bg-slate-50 my-1.5" />

                {[
                  { label: 'MSTN%', val: wk.avgMstnPct, color: wk.shortage > 0 ? 'text-rose-500' : 'text-slate-300' },
                  { label: 'ESTN%', val: wk.avgEstnPct, color: wk.excess > 0 ? 'text-amber-500' : 'text-slate-300' },
                ].map((item, i) => (
                  <div key={i} className="flex justify-between items-center group">
                    <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tight group-hover:text-[#0F172A] transition-colors">{item.label}</span>
                    <span className={clsx("font-mono text-[10px] font-black", item.color)}>
                      {item.val != null ? `${Math.round(item.val)}%` : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// Map data URL (TopoJSON)
const GEO_URL = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json"

export default function NetworkMap({ data }) {
  const [selectedNode,    setSelectedNode]    = useState(null)
  const [activeWeekIndex, setActiveWeekIndex] = useState(null)
  const [center,          setCenter]          = useState([-96, 38])
  const [zoom,            setZoom]            = useState(1)
  const [selectedSku,     setSelectedSku]     = useState('all')
  const [selectedDC,      setSelectedDC]      = useState('all') 
  const [hoveredNodeId,   setHoveredNodeId]   = useState(null)



  // 1. Dynamic Site Discovery
  const sites = useMemo(() => {
    if (!data?.length) return []
    const siteMap = {}
    
    // Scan unique sites
    data.forEach(r => {
      const id = r["Site ID"] || r["Site"]
      if (!id || siteMap[id]) return
      
      const type = (r["Site Type"] || "DC").trim().toLowerCase() === 'factory' ? 'Factory' : 'DC'
      
      // Handle missing/zero coordinates with a deterministic "Jitter" spread 
      // centered around a default Midwest location if needed
      let lat = parseFloat(r["Latitude"])
      let lon = parseFloat(r["Longitude"])
      
      if (!lat || !lon || (lat === 0 && lon === 0)) {
        // Fallback: Create a small grid around Midwest
        const idx = Object.keys(siteMap).length
        lat = 41.8781 + (Math.floor(idx / 3) * 0.5) - 0.5
        lon = -87.6298 + ((idx % 3) * 0.5) - 0.5
      }

      siteMap[id] = {
        id,
        type,
        label: r["Location"] !== "N/A" ? r["Location"] : (type === 'Factory' ? 'Manufacturing Hub' : 'Distribution Center'),
        city:  r["Location"] !== "N/A" ? r["Location"] : id,
        lat,
        lng: lon
      }
    })
    
    return Object.values(siteMap)
  }, [data])

  const getDynamicNodeColor = (siteId) => {
    const site = sites.find(s => s.id === siteId)
    const isFactory = site?.type === 'Factory'
    
    if (selectedSku === 'all') return isFactory ? '#F59E0B' : '#60a5fa' // Factory: Yellow, DC: Blue
    const status = siteStatusForWeek[siteId] || 'healthy'
    if (status === 'healthy') return '#10B981' // Green
    return '#EF4444' // Red for shortage/excess
  }

  // 2. Dynamic Factory → DC mapping
  const factoryDcMap = useMemo(() => {
    const factory = sites.find(s => s.type === 'Factory')
    const dcs = sites.filter(s => s.type === 'DC').map(s => s.id)
    if (!factory) return {}
    return { [factory.id]: dcs }
  }, [sites])

  const handleZoomIn  = () => setZoom(z => Math.min(10, z * 1.5))
  const handleZoomOut = () => setZoom(z => Math.max(1, z / 1.5))
  const handleReset   = () => { setZoom(1); setCenter([-96, 38]) }

  const allWeeks = useMemo(() => {
    if (!data?.length) return []
    const map = {}
    data.forEach(r => {
      if (!map[r.Week_Index]) map[r.Week_Index] = r.Week || null
    })
    return Object.keys(map)
      .map(k => ({ weekIndex: +k, weekDate: map[k] }))
      .sort((a, b) => a.weekIndex - b.weekIndex)
  }, [data])

  useEffect(() => {
    if (allWeeks.length && activeWeekIndex === null) setActiveWeekIndex(allWeeks[0].weekIndex)
  }, [allWeeks])

  useEffect(() => {
    setSelectedSku('all')
    setSelectedDC('all')
  }, [selectedNode])

  const effectiveSiteIds = useMemo(() => {
    if (!selectedNode) return []
    if (selectedNode.type === 'Factory') {
      const connected = factoryDcMap[selectedNode.id] || []
      if (selectedDC === 'all') return connected
      return Array.isArray(selectedDC) ? selectedDC : [selectedDC]
    }
    return [selectedNode.id]
  }, [selectedNode, selectedDC, factoryDcMap])

  const skusForNode = useMemo(() => {
    if (!data?.length || !effectiveSiteIds.length) return []
    const siteKey = data[0]?.["Site ID"] ? "Site ID" : "Site"
    const skus = [...new Set(data.filter(r => effectiveSiteIds.includes(r[siteKey])).map(r => r.SKU))].filter(Boolean).sort()
    return skus
  }, [data, effectiveSiteIds])

  const siteStatusForWeek = useMemo(() => {
    if (!data?.length || activeWeekIndex === null) return {}
    const result = {}
    const siteKey = data[0]?.["Site ID"] ? "Site ID" : "Site"
    
    sites.forEach(site => {
      const rows = data.filter(r => 
        r[siteKey] === site.id && 
        r.Week_Index === activeWeekIndex &&
        (selectedSku === 'all' || r.SKU === selectedSku)
      )
      if (!rows.length) { result[site.id] = 'healthy'; return }
      let endInv = 0, safetyStock = 0, maxStock = 0
      const seen = new Set()
      rows.forEach(r => {
        endInv += (r['End. Inventory'] || 0)
        const k = `${r.SKU}|${r[siteKey]}`
        if (!seen.has(k)) {
          safetyStock += (r['Target Safety Stock (in Units)'] || 0)
          maxStock    += (r['Target Max Stock (in Units)'] || 0)
          seen.add(k)
        }
      })
      result[site.id] = getStatus(endInv, safetyStock, maxStock)
    })
    return result
  }, [data, activeWeekIndex, sites, selectedSku])

  const siteWeekData = useMemo(() => {
    if (!data?.length || !effectiveSiteIds.length) return []
    const siteKey = data[0]?.["Site ID"] ? "Site ID" : "Site"
    
    const relevant = data.filter(r =>
      effectiveSiteIds.includes(r[siteKey]) && (selectedSku === 'all' || r.SKU === selectedSku)
    )
    if (!relevant.length) return []
    const weeks = [...new Set(relevant.map(r => r.Week_Index))].sort((a, b) => a - b)
    return weeks.map(weekIdx => {
      const rows = relevant.filter(r => r.Week_Index === weekIdx)
      let endInv = 0, safetyStock = 0, maxStock = 0, demand = 0, supply = 0,
          backorder = 0, shortage = 0, excess = 0, estnPct = 0, mstnPct = 0,
          estnCount = 0, mstnCount = 0, startInv = 0, plannedProd = 0, confirmProd = 0, forecast = 0
      const seen = new Set()
      rows.forEach(r => {
        endInv      += (r['End. Inventory'] || 0)
        startInv    += (r['Start Inventory'] || 0)
        demand      += (r['Total Demand'] || 0)
        forecast    += (r['Total Forecast/Order'] || 0)
        supply      += (r['Total Supply'] || 0)
        backorder   += (r['End. Backorder'] || 0)
        plannedProd += (r['Planned Prod'] || 0)
        confirmProd += (r['Confirm Prod'] || 0)
        shortage    += (r['Shortage'] || 0)
        excess      += (r['Excess'] || 0)
        if (r['ESTN%'] !== undefined) { estnPct += (r['ESTN%'] || 0); estnCount++ }
        if (r['MSTN%'] !== undefined) { mstnPct += (r['MSTN%'] || 0); mstnCount++ }
        const k = `${r.SKU}|${r[siteKey]}`
        if (!seen.has(k)) {
          safetyStock += (r['Target Safety Stock (in Units)'] || 0)
          maxStock    += (r['Target Max Stock (in Units)'] || 0)
          seen.add(k)
        }
      })
      return {
        weekIndex:   weekIdx,
        weekDate:    rows[0]?.Week || null,
        endInv, safetyStock, maxStock, demand, supply, backorder, shortage, excess,
        startInv, plannedProd, confirmProd, forecast,
        fillRate:    demand > 0 ? (Math.min(1.0, (supply / demand)) * 100) : 100,
        avgEstnPct:  estnCount > 0 ? estnPct / estnCount : null,
        avgMstnPct:  mstnCount > 0 ? mstnCount > 0 ? mstnPct / mstnCount : null : null,
        status:      getStatus(endInv, safetyStock, maxStock),
      }
    })
  }, [data, effectiveSiteIds, selectedSku])

  const siteFlows = useMemo(() => {
    if (!data?.length) return {}
    const flows = {}
    const siteKey = data[0]?.["Site ID"] ? "Site ID" : "Site"
    data.forEach(r => { flows[r[siteKey]] = (flows[r[siteKey]] || 0) + (r['Total Supply'] || 0) })
    return flows
  }, [data])

  const flowVals = Object.values(siteFlows).filter(Boolean)
  const minFlow  = Math.min(...flowVals)
  const maxFlow  = Math.max(...flowVals)
  const flowToStroke = (id) => {
    const f = siteFlows[id] || 0
    if (!f || maxFlow === minFlow) return 1.5
    return 1.5 + ((f - minFlow) / (maxFlow - minFlow)) * 4.5
  }

  return (
    <div className="flex-1 flex gap-4 min-h-0 overflow-hidden">

      {/* ── LEFT: MAP ── */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
        <div
          className="flex-1 relative rounded-2xl overflow-hidden shadow-sm border border-slate-200 bg-slate-50"
        >
          {/* Subtle Grid Overlay */}
          <div className="absolute inset-0 opacity-[0.4] pointer-events-none" 
            style={{ backgroundImage: 'radial-gradient(#e2e8f0 0.8px, transparent 0.8px)', backgroundSize: '16px 16px' }} 
          />

          {/* Title Overlay */}
          <div className="absolute top-5 left-6 z-20 pointer-events-none">
            <div className="bg-white/80 backdrop-blur shadow-sm border border-slate-100 px-4 py-2 rounded-xl">
              <h3 className="text-sm font-black text-[#0F172A] tracking-tight leading-none uppercase tracking-widest">
                USA Supply Chain Network
              </h3>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.15em] mt-1">
                Intelligence Visualization
              </p>
            </div>
          </div>

          {/* Zoom Controls */}
          <div className="absolute bottom-6 right-6 z-30 flex items-center gap-1 bg-white/90 backdrop-blur border border-slate-200 p-1 rounded-2xl shadow-lg">
            <button
              onClick={handleZoomIn}
              className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-blue-600 hover:bg-slate-50 transition-all active:scale-95"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <div className="w-px h-5 bg-slate-100 mx-0.5" />
            <button
              onClick={handleZoomOut}
              className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-blue-600 hover:bg-slate-50 transition-all active:scale-95"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <div className="w-px h-5 bg-slate-100 mx-0.5" />
            <button
              onClick={handleReset}
              className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-blue-600 hover:bg-slate-50 transition-all active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Legend Overlay */}
          <div
            className="absolute bottom-6 left-6 z-20 flex flex-wrap items-center gap-5 px-5 py-2.5 rounded-2xl bg-white/90 backdrop-blur border border-slate-200 shadow-lg"
          >
            <span className="text-[9px] font-black text-[#0F172A] uppercase tracking-[0.2em] mr-1">Legend</span>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-blue-500 shadow-sm shadow-blue-200" />
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">DC</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-amber-500 shadow-sm shadow-amber-200" />
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Factory</span>
            </div>
            <div className="w-px h-3 bg-slate-100 mx-1" />
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-0.5 bg-slate-200 rounded-full" />
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Routes</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-0.5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.4)]" />
              <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest font-black">Active</span>
            </div>
          </div>

          {/* Map Viewport */}
          <div className="absolute inset-0">
            <ComposableMap
              projection="geoAlbersUsa"
              projectionConfig={{ scale: 1000 }}
              style={{ width: "100%", height: "100%" }}
            >
              <ZoomableGroup
                zoom={zoom}
                center={center}
              >
                {/* Visual Glow Filters */}
                <defs>
                   <filter id="glow">
                      <feGaussianBlur stdDeviation="1" result="coloredBlur" />
                      <feMerge>
                         <feMergeNode in="coloredBlur" />
                         <feMergeNode in="SourceGraphic" />
                      </feMerge>
                   </filter>
                   <filter id="path-glow">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                   </filter>
                </defs>

                <Geographies geography={GEO_URL}>
                  {({ geographies }) =>
                    geographies.map((geo) => (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        style={{
                          default: { fill: "#f1f5f9", stroke: "#e2e8f0", strokeWidth: 0.75, outline: "none" },
                          hover:   { fill: "#e2e8f0", stroke: "#cbd5e1", strokeWidth: 1, outline: "none" },
                          pressed: { fill: "#cbd5e1", outline: "none" }
                        }}
                      />
                    ))
                  }
                </Geographies>

                {/* Connection Lines (Flows) */}
                <g filter="url(#glow)">
                  {(() => {
                    const factory = sites.find(s => s.type === 'Factory')
                    if (!factory) return null
                    
                    return sites.filter(s => s.type === 'DC').map(dc => {
                      const fromCoords = [factory.lng, factory.lat]
                      const toCoords   = [dc.lng, dc.lat]
                      const sw = flowToStroke(dc.id)
                      const isSelected = selectedNode?.id === dc.id || selectedNode?.id === factory.id
                      
                      return (
                        <Line
                          key={`flow-${dc.id}`}
                          from={fromCoords}
                          to={toCoords}
                          stroke={isSelected ? "#3b82f6" : "#e2e8f0"}
                          strokeWidth={sw}
                          strokeLinecap="round"
                          opacity={isSelected ? 0.9 : 0.6}
                        />
                      )
                    })
                  })()}
                </g>

                {/* Site Markers */}
                {sites.map(site => {
                const status = siteStatusForWeek[site.id] || 'healthy'
                const meta = STATUS_META[status]
                const nodeColor = getDynamicNodeColor(site.id)
                const isSelected = selectedNode?.id === site.id

                  return (
                    <Marker 
                      key={site.id} 
                      coordinates={[site.lng, site.lat]}
                      onClick={() => setSelectedNode(prev => prev?.id === site.id ? null : site)}
                    >
                      <g 
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredNodeId(site.id)}
                        onMouseLeave={() => setHoveredNodeId(null)}
                      >
                        {/* Selected Pulsing Aura */}
                        {isSelected && (
                          <motion.circle
                            r="15"
                            fill="transparent"
                            stroke={nodeColor}
                            strokeWidth="2"
                            animate={{ scale: [1, 1.3, 1], opacity: [0.6, 0, 0.6] }}
                            transition={{ repeat: Infinity, duration: 2.5 }}
                          />
                        )}

                        {/* Outer Soft Glow */}
                        <circle 
                          r={site.type === 'Factory' ? (isSelected ? 14 : 12) : (isSelected ? 10 : 8)} 
                          fill={nodeColor} 
                          opacity={0.3} 
                          filter="url(#glow)" 
                        />
                        
                        {/* Main Interaction Circle */}
                        <motion.circle
                          r={site.type === 'Factory' ? (isSelected ? 9 : 8) : (isSelected ? 7 : 6)}
                          fill={nodeColor}
                          stroke="#ffffff"
                          strokeWidth="2"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          whileHover={{ scale: 1.3, transition: { duration: 0.2 } }}
                          className="shadow-sm"
                        />

                        {/* Label */}
                        <g transform={`translate(0, ${isSelected ? 20 : 16})`}>
                           <rect 
                             x="-40" y="-10" width="80" height="18" rx="8" 
                             fill="white"
                             stroke="#e2e8f0"
                             strokeWidth="1"
                             className="shadow-sm transition-opacity duration-200"
                           />
                           <text
                             textAnchor="middle"
                             fontSize="9"
                             fontWeight="900"
                             className="transition-all duration-200 uppercase tracking-widest"
                             fill={isSelected ? "#0F172A" : "#94a3b8"}
                           >
                             {site.city}
                           </text>
                        </g>
                      </g>
                    </Marker>
                  )
                })}
              </ZoomableGroup>
            </ComposableMap>
          </div>
        </div>
      </div>

      {/* ── RIGHT: DETAIL PANE ── */}
      <div
        className="w-[320px] h-full flex-shrink-0 flex flex-col rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative bg-white"
      >
      {/* Content Area */}
      <AnimatePresence mode="wait">
        {selectedNode ? (
          <motion.div
            key={selectedNode.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col min-h-0 overflow-hidden"
          >
            <NodeDetailPane
              node={selectedNode}
              weekData={siteWeekData}
              activeWeekIndex={activeWeekIndex}
              onClose={() => setSelectedNode(null)}
              allWeeks={allWeeks}
              onSelectWeek={setActiveWeekIndex}
              skuList={skusForNode}
              selectedSku={selectedSku}
              onSelectSku={setSelectedSku}
              selectedDC={selectedDC}
              onSelectDC={setSelectedDC}
              dcSites={sites.filter(s => s.type === 'DC')}
              onSwitchNode={(id) => {
                const target = sites.find(s => s.id === id)
                if (target) setSelectedNode(target)
              }}
            />
          </motion.div>
        ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-6"
              style={{ minHeight: 400 }}
            >
              <div className="relative">
                <div className="w-20 h-20 rounded-[2rem] flex items-center justify-center bg-blue-50 border border-blue-100 relative z-10 shadow-sm">
                  <Warehouse className="w-10 h-10 text-blue-500" />
                </div>
                <div className="absolute inset-0 bg-blue-100/40 blur-3xl rounded-full" />
              </div>

              <div>
                <p className="text-sm font-black text-[#0F172A] tracking-widest uppercase italic">Inspection Required</p>
                <p className="text-[10px] text-slate-400 mt-2 leading-relaxed font-bold tracking-wide uppercase">
                  Select a planning horizon or node to analyze Supply Health.
                </p>
              </div>

              <div className="w-full space-y-2 mt-4 overflow-y-auto max-h-[300px] custom-scrollbar pr-1">
                {sites.map(site => {
                  const status = siteStatusForWeek[site.id] || 'healthy'
                  const meta   = STATUS_META[status]
                  return (
                    <button
                      key={site.id}
                      onClick={() => setSelectedNode(site)}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl border border-slate-50 hover:border-amber-200 bg-slate-50/50 hover:bg-amber-50 transition-all text-left group overflow-hidden shadow-sm"
                    >
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: getDynamicNodeColor(site.id) }} />
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-black text-slate-700 group-hover:text-[#0F172A] uppercase block leading-tight">{site.id}</span>
                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{site.city}</span>
                      </div>
                      {status !== 'healthy' && (
                        <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: meta.color }}>
                          {meta.label}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
