import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Building2, Warehouse, ChevronLeft, ChevronRight, X,
  AlertTriangle, CheckCircle, TrendingUp, ZoomIn, ZoomOut, RotateCcw
} from 'lucide-react'
import clsx from 'clsx'

// ── GEO PROJECTION (Albers USA) ───────────────────────────────────────────────
function project(lat, lon) {
  const rad = Math.PI / 180
  const lon0 = -96 * rad, lat0 = 37.5 * rad
  const lat1 = 29.5 * rad, lat2 = 45.5 * rad
  const n = 0.5 * (Math.sin(lat1) + Math.sin(lat2))
  const c = Math.cos(lat1) ** 2 + 2 * n * Math.sin(lat1)
  const rho0 = Math.sqrt(c - 2 * n * Math.sin(lat0)) / n
  const theta = n * (lon * rad - lon0)
  const rho = Math.sqrt(c - 2 * n * Math.sin(lat * rad)) / n
  return { x: (rho * Math.sin(theta)) * 900 + 500, y: (rho0 - rho * Math.cos(theta)) * 900 + 280 }
}

const USA_PATH = "M903,184c-3-22-26-30-49-16c-17-7-35-15-51-24c-12-6-29-15-28-28l1-1c0-4,13-8,14-11c2-3-11-2-11-2l1-4c-6-1-11,3-18,2c-12-3-25-10-38-11c-14-1-29,1-43,3c-14,2-27,7-41,10c-15,4-30,7-46,11c-16,3-33,12-46,24c-12,11-21,27-25,43c-3,12-2,24,0,36c1,6,3,12,5,18c2,6,4,13,5,19c1,5-1,10,0,15c1,7,6,13,10,18c4,5,7,12,8,19c1,9-3,19-2,27l2,1c0,0-1,14,0,16c1,3,10,3,12,6c1,3-6,11-6,12c0,0,12,0,12,0s0,6,0,6s-10,3-10,3s4,5,4,5s-6,5-6,5s1,5,1,5s6,0,6,0s-1,13,0,21c1,9,4,18,7,26c3,8,7,17,8,26c1,9-1,19,3,27c6,13,3,32,15,39c12,7,13-2,21-1c7,1,7,14,14,15c8,0,15-8,23-8c10,0,20,7,31,7c11,0,22-6,31-13c9-6,15-16,21-26c7-12,17-21,23-33c6-11,8-24,10-36c1-11,0-23,2-34c2-8,8-16,11-23c4-9,8-18,10-28c2-11,0-23,2-33c2-8,7-15,8-22C903,212,897,198,903,184zM161,215c-15,3-29,11-40,22c-15,15,3,31,0,52c-4,25-34,22-54,42c-22,23,5,56-4,86c-7,22-26,45-31,68c-4,18,0,37,8,53c9,19,4,38,13,57c6,12,17,21,25,32c7,9,12,21,21,28c0,0,15-11,15-11s-5-6-5-6s12-7,12-7s-11-13-11-13s6-15,6-15s-1-10-1-10s-5,0-5,0c4-11,12-19,16-30c5-14,0-30,2-44c1-12,8-21,11-32c5-17,4-35,3-53c0-15-5-29-4-44c1-14,12-25,17-38c5-13,6-28,6-43c0-11-2-21,0-32C188,241,175,213,161,215z"

const SITES = [
  { id: 'FAC_01', type: 'Factory', label: 'Manufacturing Hub', city: 'North Bergen', lat: 40.7831, lng: -74.0202 },
  { id: 'DC_01',  type: 'DC',      label: 'Regional DC',       city: 'Chicago',      lat: 41.8781, lng: -87.6298 },
  { id: 'DC_02',  type: 'DC',      label: 'Regional DC',       city: 'Dallas',       lat: 32.7767, lng: -96.7970 },
  { id: 'DC_03',  type: 'DC',      label: 'Regional DC',       city: 'Atlanta',      lat: 33.7490, lng: -84.3880 },
  { id: 'DC_04',  type: 'DC',      label: 'Distribution Hub',  city: 'Los Angeles',  lat: 34.0522, lng: -118.2437 },
  { id: 'DC_05',  type: 'DC',      label: 'Northeast DC',      city: 'Jersey City',  lat: 40.7178, lng: -74.0431 },
]

function getStatus(endInv, safetyStock, maxStock) {
  if (endInv < safetyStock) return 'shortage'
  if (endInv > maxStock)    return 'excess'
  return 'healthy'
}

const STATUS_META = {
  shortage: { label: 'Shortage', color: '#EF4444', light: 'rgba(239,68,68,0.15)',  icon: AlertTriangle, cls: 'text-red-400'     },
  healthy:  { label: 'Healthy',  color: '#10B981', light: 'rgba(16,185,129,0.15)', icon: CheckCircle,   cls: 'text-emerald-400' },
  excess:   { label: 'Excess',   color: '#3B82F6', light: 'rgba(59,130,246,0.15)',  icon: TrendingUp,    cls: 'text-blue-400'    },
}

// ── WEEK SLIDER ───────────────────────────────────────────────────────────────
const VISIBLE = 7
function WeekSlider({ weeks, activeWeekIndex, onSelect }) {
  const [winStart, setWinStart] = useState(0)

  // Keep the active week visible
  useEffect(() => {
    const pos = weeks.findIndex(w => w.weekIndex === activeWeekIndex)
    if (pos === -1) return
    if (pos < winStart)               setWinStart(Math.max(0, pos - 2))
    else if (pos >= winStart + VISIBLE) setWinStart(Math.min(weeks.length - VISIBLE, pos - 4))
  }, [activeWeekIndex, weeks])

  const canLeft  = winStart > 0
  const canRight = winStart + VISIBLE < weeks.length
  const visible  = weeks.slice(winStart, winStart + VISIBLE)

  const activeIdx  = weeks.findIndex(w => w.weekIndex === activeWeekIndex)
  const sliderPct  = weeks.length > 1 ? (activeIdx / (weeks.length - 1)) * 100 : 0

  return (
    <div
      className="flex-shrink-0 px-4 py-2 rounded-2xl"
      style={{ background: '#1E293B' }}
    >
      <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
        Slide to view weekly supply chain data on the map
      </p>

      {/* Cards row */}
      <div className="flex items-center gap-2">
        {/* Left arrow */}
        <button
          disabled={!canLeft}
          onClick={() => setWinStart(w => Math.max(0, w - 1))}
          className="w-7 h-7 rounded-full flex items-center justify-center transition-all flex-shrink-0"
          style={{ background: canLeft ? '#1E293B' : 'transparent', opacity: canLeft ? 1 : 0.3 }}
        >
          <ChevronLeft className="w-4 h-4 text-slate-300" />
        </button>

        {/* Week cards */}
        <div className="flex-1 flex gap-1.5 overflow-hidden">
          {visible.map((wk) => {
            const isActive = wk.weekIndex === activeWeekIndex
            const d        = wk.weekDate ? new Date(wk.weekDate) : null
            const month    = d ? d.toLocaleString('default', { month: 'long' }) : 'Week'
            const day      = d ? d.getDate() : wk.weekIndex
            const dayStr   = String(day).padStart(2, '0')
            const dateStr  = wk.weekDate || `Week ${wk.weekIndex}`

            return (
              <motion.button
                key={wk.weekIndex}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onSelect(wk.weekIndex)}
                className="flex-1 flex flex-col items-center rounded-xl px-2 py-1.5 transition-all min-w-0"
                style={{
                  background: isActive ? '#1E3A5F' : '#2D3748',
                  border: `1.5px solid ${isActive ? '#3B82F6' : 'transparent'}`,
                }}
              >
                {isActive ? (
                  <>
                    <span className="text-[8px] font-bold text-blue-400 truncate w-full text-center">{month.slice(0,3)}</span>
                    <span className="text-xl font-black text-white leading-none">{dayStr}</span>
                    <span className="text-[8px] font-bold text-blue-300">Week_{wk.weekIndex}</span>
                    <span className="text-[7px] text-slate-400">{dateStr}</span>
                  </>
                ) : (
                  <>
                    <span className="text-[8px] font-bold text-slate-400 truncate w-full text-center">{month}</span>
                    <span className="text-sm font-black text-slate-200 leading-tight">{day}</span>
                    <span className="text-[8px] text-slate-500">Week_{wk.weekIndex}</span>
                    <span className="text-[7px] text-slate-600">{dateStr}</span>
                  </>
                )}
              </motion.button>
            )
          })}
        </div>

        {/* Right arrow */}
        <button
          disabled={!canRight}
          onClick={() => setWinStart(w => Math.min(weeks.length - VISIBLE, w + 1))}
          className="w-7 h-7 rounded-full flex items-center justify-center transition-all flex-shrink-0"
          style={{ background: canRight ? '#1E293B' : 'transparent', opacity: canRight ? 1 : 0.3 }}
        >
          <ChevronRight className="w-4 h-4 text-slate-300" />
        </button>
      </div>

      {/* Timeline scrubber */}
      <div className="mt-2 px-10">
        <div className="relative h-1 rounded-full" style={{ background: '#2D3748' }}>
          {/* Track fill */}
          <div
            className="absolute top-0 left-0 h-1 rounded-full transition-all duration-300"
            style={{ width: `${sliderPct}%`, background: '#3B82F6' }}
          />
          {/* Dots for each week */}
          {weeks.map((wk, i) => {
            const pct   = weeks.length > 1 ? (i / (weeks.length - 1)) * 100 : 0
            const isAct = wk.weekIndex === activeWeekIndex
            return (
              <button
                key={wk.weekIndex}
                onClick={() => onSelect(wk.weekIndex)}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full transition-all"
                style={{
                  left: `${pct}%`,
                  width:  isAct ? 12 : 6,
                  height: isAct ? 12 : 6,
                  background: isAct ? '#60A5FA' : '#334155',
                  border: isAct ? '2px solid #93C5FD' : 'none',
                  zIndex: isAct ? 2 : 1,
                }}
              />
            )
          })}
        </div>
        {/* Active date label */}
        <div className="text-center mt-2">
          <span className="text-[11px] font-bold text-blue-400">
            {(() => {
              const w = weeks.find(wk => wk.weekIndex === activeWeekIndex)
              return w?.weekDate || `Week ${activeWeekIndex}`
            })()}
          </span>
        </div>
      </div>
    </div>
  )
}

// ── NODE DETAIL PANE ──────────────────────────────────────────────────────────
function NodeDetailPane({ node, weekData, activeWeekIndex, onClose, allWeeks, onSelectWeek }) {
  const wk = weekData.find(w => w.weekIndex === activeWeekIndex) || weekData[0]
  const meta = wk ? STATUS_META[wk.status] : null
  const StatusIcon = meta?.icon

  const activeWeek = allWeeks.find(w => w.weekIndex === activeWeekIndex)
  const activeDate = activeWeek?.weekDate || `Week ${activeWeekIndex}`

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center"
            style={{ background: node.type === 'Factory' ? '#92400E' : '#1E3A5F' }}
          >
            {node.type === 'Factory'
              ? <Building2 className="w-5 h-5 text-amber-300" />
              : <Warehouse  className="w-5 h-5 text-blue-300" />
            }
          </div>
          <div>
            <h3 className="text-base font-black text-white">{node.id}</h3>
            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{node.city}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="w-7 h-7 flex items-center justify-center rounded-xl hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Active week status */}
      {wk && meta && (
        <div className="px-5 py-4 border-b border-slate-800">
          <div className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1">{activeDate}</div>
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background: meta.light }}
          >
            <StatusIcon className="w-4 h-4" style={{ color: meta.color }} />
            <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: meta.color }}>
              {meta.label}
            </span>
          </div>

          {/* Key metrics */}
          <div className="mt-3 space-y-1.5">
            {[
              { label: 'End Inventory',  val: wk.endInv,      bold: true },
              { label: 'Safety Stock',   val: wk.safetyStock, note: 'min' },
              { label: 'Max Stock',      val: wk.maxStock,    note: 'max' },
              { label: 'Demand',         val: wk.demand },
              { label: 'Supply',         val: wk.supply },
              { label: 'Shortage',       val: wk.shortage,    alert: wk.shortage > 0 },
              { label: 'Excess',         val: wk.excess,      excess: wk.excess > 0 },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="text-[10px] text-slate-500">
                  {item.label}{item.note && <span className="text-[8px] text-slate-600 ml-1">({item.note})</span>}
                </span>
                <span className={clsx(
                  'font-mono text-[11px] tabular-nums',
                  item.bold  && 'font-black text-white',
                  item.alert && item.val > 0 && 'text-red-400 font-bold',
                  item.excess && item.val > 0 && 'text-amber-400 font-bold',
                  !item.bold && !item.alert && !item.excess && 'text-slate-300 font-semibold'
                )}>
                  {Math.round(item.val).toLocaleString()}
                </span>
              </div>
            ))}
          </div>

          {/* Percentage signals */}
          {(wk.avgEstnPct !== null || wk.avgMstnPct !== null) && (
            <div className="mt-3 pt-2 border-t border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-500">ESTN% <span className="text-[8px]">(shortage)</span></span>
                <span className={clsx('font-mono text-[11px] font-bold', wk.avgEstnPct > 0 ? 'text-red-400' : 'text-slate-500')}>
                  {wk.avgEstnPct === null ? 'N/A' : `${wk.avgEstnPct.toFixed(1)}%`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-500">MSTN% <span className="text-[8px]">(excess)</span></span>
                <span className={clsx('font-mono text-[11px] font-bold', wk.avgMstnPct > 0 ? 'text-amber-400' : 'text-slate-500')}>
                  {wk.avgMstnPct === null ? 'N/A' : `${wk.avgMstnPct.toFixed(1)}%`}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* All weeks mini-list */}
      <div className="flex-1 overflow-y-auto px-5 py-3">
        <div className="text-[9px] font-bold text-slate-600 uppercase tracking-widest mb-2">All Weeks</div>
        <div className="space-y-1">
          {weekData.map(w => {
            const m   = STATUS_META[w.status]
            const isA = w.weekIndex === activeWeekIndex
            const d   = w.weekDate ? new Date(w.weekDate) : null
            const lbl = d ? d.toLocaleString('default', { month: 'short', day: 'numeric' }) : `W${w.weekIndex}`
            return (
              <button
                key={w.weekIndex}
                onClick={() => onSelectWeek(w.weekIndex)}
                className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg transition-all text-left"
                style={{
                  background: isA ? m.light : 'transparent',
                  border: `1px solid ${isA ? m.color + '40' : 'transparent'}`,
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: m.color }} />
                  <span className="text-[10px] font-bold" style={{ color: isA ? m.color : '#94A3B8' }}>{lbl}</span>
                  <span className="text-[9px] font-mono text-slate-600">W{w.weekIndex}</span>
                </div>
                <span className="text-[9px] font-bold uppercase" style={{ color: m.color }}>{m.label}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function NetworkMap({ data }) {
  const [selectedNode,    setSelectedNode]    = useState(null)
  const [activeWeekIndex, setActiveWeekIndex] = useState(null)
  const [zoom,            setZoom]            = useState(100)

  // All unique weeks from the full dataset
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

  // Initialise active week to first week when data arrives
  useEffect(() => {
    if (allWeeks.length && activeWeekIndex === null) setActiveWeekIndex(allWeeks[0].weekIndex)
  }, [allWeeks])

  // Per-site status for the ACTIVE week (drives node colours on map)
  const siteStatusForWeek = useMemo(() => {
    if (!data?.length || activeWeekIndex === null) return {}
    const result = {}
    SITES.forEach(site => {
      const rows = data.filter(r => r.Site === site.id && r.Week_Index === activeWeekIndex)
      if (!rows.length) { result[site.id] = 'healthy'; return }
      let endInv = 0, safetyStock = 0, maxStock = 0
      const seen = new Set()
      rows.forEach(r => {
        endInv += (r['End. Inventory'] || 0)
        const k = `${r.SKU}|${r.Site}`
        if (!seen.has(k)) {
          safetyStock += (r['Target Safety Stock (in Units)'] || 0)
          maxStock    += (r['Target Max Stock (in Units)'] || 0)
          seen.add(k)
        }
      })
      result[site.id] = getStatus(endInv, safetyStock, maxStock)
    })
    return result
  }, [data, activeWeekIndex])

  // Full per-week breakdown for selected node (right pane list)
  const siteWeekData = useMemo(() => {
    if (!data?.length || !selectedNode) return []
    const relevant = data.filter(r => r.Site === selectedNode.id)
    if (!relevant.length) return []
    const weeks = [...new Set(relevant.map(r => r.Week_Index))].sort((a, b) => a - b)
    return weeks.map(weekIdx => {
      const rows = relevant.filter(r => r.Week_Index === weekIdx)
      let endInv = 0, safetyStock = 0, maxStock = 0, demand = 0, supply = 0,
          backorder = 0, shortage = 0, excess = 0, estnPct = 0, mstnPct = 0,
          estnCount = 0, mstnCount = 0
      const seen = new Set()
      rows.forEach(r => {
        endInv    += (r['End. Inventory'] || 0)
        demand    += (r['Total Forecast/Order'] || r['Total Demand'] || 0)
        supply    += (r['Total Supply'] || 0)
        backorder += (r['End. Backorder'] || 0)
        shortage  += (r['Shortage'] || 0)
        excess    += (r['Excess'] || 0)
        if (r['ESTN%'] !== undefined) { estnPct += (r['ESTN%'] || 0); estnCount++ }
        if (r['MSTN%'] !== undefined) { mstnPct += (r['MSTN%'] || 0); mstnCount++ }
        const k = `${r.SKU}|${r.Site}`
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
        avgEstnPct:  estnCount > 0 ? estnPct / estnCount : null,
        avgMstnPct:  mstnCount > 0 ? mstnPct / mstnCount : null,
        status:      getStatus(endInv, safetyStock, maxStock),
      }
    })
  }, [data, selectedNode])

  // Flow thickness
  const siteFlows = useMemo(() => {
    if (!data?.length) return {}
    const flows = {}
    data.forEach(r => { flows[r.Site] = (flows[r.Site] || 0) + (r['Total Supply'] || 0) })
    return flows
  }, [data])
  const flowVals = Object.values(siteFlows).filter(Boolean)
  const minFlow  = Math.min(...flowVals)
  const maxFlow  = Math.max(...flowVals)
  const flowToStroke = (id) => {
    const f = siteFlows[id] || 0
    if (!f || maxFlow === minFlow) return 1.5
    return 1.5 + ((f - minFlow) / (maxFlow - minFlow)) * 5.5
  }

  return (
    <div className="flex-1 flex gap-4 min-h-0 overflow-hidden">

      {/* ── LEFT: MAP + SLIDER ── */}
      <div className="flex-1 flex flex-col gap-2 min-w-0 min-h-0">

        {/* Week Slider */}
        {allWeeks.length > 0 && activeWeekIndex !== null && (
          <WeekSlider
            weeks={allWeeks}
            activeWeekIndex={activeWeekIndex}
            onSelect={setActiveWeekIndex}
          />
        )}

        {/* Map */}
        <div
          className="flex-1 relative rounded-2xl overflow-hidden"
          style={{ background: '#4B5563' }}
        >
          {/* Title top-left */}
          <div className="absolute top-3 left-4 z-20">
            <h3 className="text-sm font-black text-white tracking-tight drop-shadow">USA Map</h3>
          </div>

          {/* Zoom controls */}
          <div className="absolute top-4 right-4 z-20 flex flex-col gap-1">
            <button
              onClick={() => setZoom(z => Math.min(200, z + 10))}
              className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white transition-colors"
              style={{ background: '#1E293B' }}
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom(z => Math.max(50, z - 10))}
              className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white transition-colors"
              style={{ background: '#1E293B' }}
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom(100)}
              className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white transition-colors"
              style={{ background: '#1E293B' }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Legend */}
          <div
            className="absolute bottom-4 left-4 z-20 flex items-center gap-4 px-3 py-2 rounded-xl"
            style={{ background: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(8px)' }}
          >
            {Object.entries(STATUS_META).map(([k, m]) => (
              <div key={k} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full" style={{ background: m.color }} />
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{m.label}</span>
              </div>
            ))}
            <div className="w-px h-3 bg-slate-700" />
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full" style={{ background: '#F59E0B' }} />
              <span className="text-[9px] font-bold text-slate-400">Factory</span>
            </div>
          </div>

          {/* SVG */}
          <div className="absolute inset-0">
            <motion.svg
              viewBox="0 0 1000 600"
              preserveAspectRatio="xMidYMid slice"
              width="100%"
              height="100%"
              animate={{ scale: zoom / 100 }}
              transition={{ type: 'spring', stiffness: 180, damping: 24 }}
            >
              {/* Ocean background */}
              <rect x="0" y="0" width="1000" height="600" fill="#4B5563" />

              {/* Land */}
              <path d={USA_PATH} fill="#6B7280" stroke="#9CA3AF" strokeWidth="1.5" />

              {/* Routes */}
              <g>
                {SITES.filter(s => s.type === 'DC').map(dc => {
                  const start = project(40.7831, -74.0202)
                  const end   = project(dc.lat, dc.lng)
                  const sw    = flowToStroke(dc.id)
                  const isHighlighted = selectedNode?.id === dc.id || selectedNode?.id === 'FAC_01'
                  const midX  = (start.x + end.x) / 2
                  const midY  = (start.y + end.y) / 2 - 50
                  const pathD = `M ${start.x} ${start.y} Q ${midX} ${midY} ${end.x} ${end.y}`
                  return (
                    <g key={dc.id}>
                      <motion.path
                        d={pathD} fill="none"
                        stroke={isHighlighted ? '#60A5FA' : '#334155'}
                        strokeWidth={sw}
                        strokeLinecap="round"
                        opacity={isHighlighted ? 0.9 : 0.5}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1.5, delay: 0.3 }}
                      />
                      {/* Flow label */}
                      {siteFlows[dc.id] > 0 && (
                        <text x={midX} y={midY - 6} textAnchor="middle"
                          fontSize="7" fontWeight="700"
                          fill={isHighlighted ? '#93C5FD' : '#475569'}
                          opacity={isHighlighted ? 1 : 0.6}
                        >
                          {siteFlows[dc.id] >= 1000
                            ? `${(siteFlows[dc.id] / 1000).toFixed(1)}k`
                            : siteFlows[dc.id].toLocaleString()
                          }
                        </text>
                      )}
                    </g>
                  )
                })}
              </g>

              {/* Nodes */}
              {SITES.map(site => {
                const pos        = project(site.lat, site.lng)
                const status     = siteStatusForWeek[site.id] || 'healthy'
                const meta       = STATUS_META[status]
                const nodeColor  = site.type === 'Factory' ? '#F59E0B' : meta.color
                const isSelected = selectedNode?.id === site.id

                return (
                  <g key={site.id}
                     className="cursor-pointer"
                     onClick={() => setSelectedNode(prev => prev?.id === site.id ? null : site)}
                  >
                    {/* Glow ring for selected */}
                    {isSelected && (
                      <motion.circle cx={pos.x} cy={pos.y} r="20"
                        fill="none" stroke={nodeColor} strokeWidth="1.5" opacity={0.4}
                        animate={{ scale: [1, 1.4, 1], opacity: [0.4, 0, 0.4] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                      />
                    )}

                    {/* Outer ring */}
                    <circle cx={pos.x} cy={pos.y} r={isSelected ? 14 : 10}
                      fill={nodeColor} opacity={0.25}
                    />

                    {/* Main dot */}
                    <motion.circle
                      cx={pos.x} cy={pos.y}
                      r={isSelected ? 9 : 7}
                      fill={nodeColor}
                      stroke="#0F172A"
                      strokeWidth="2"
                      whileHover={{ scale: 1.3 }}
                    />

                    {/* Factory inner dot */}
                    {site.type === 'Factory' && (
                      <circle cx={pos.x} cy={pos.y} r="3" fill="#0F172A" opacity={0.6} />
                    )}

                    {/* City label */}
                    <g>
                      <rect
                        x={pos.x - 28} y={pos.y + 13}
                        width="56" height="13"
                        rx="3" fill="rgba(15,23,42,0.75)"
                      />
                      <text
                        x={pos.x} y={pos.y + 22}
                        textAnchor="middle"
                        fontSize="8" fontWeight="700"
                        fill={isSelected ? nodeColor : '#CBD5E1'}
                      >
                        {site.city}
                      </text>
                    </g>
                  </g>
                )
              })}
            </motion.svg>
          </div>
        </div>
      </div>

      {/* ── RIGHT: DETAIL PANE (always present) ── */}
      <div
        className="w-[320px] flex-shrink-0 flex flex-col rounded-2xl overflow-hidden"
        style={{ background: '#374151', border: '1px solid #4B5563' }}
      >
        <AnimatePresence mode="wait">
          {selectedNode ? (
            <motion.div
              key={selectedNode.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex flex-col min-h-0"
            >
              <NodeDetailPane
                node={selectedNode}
                weekData={siteWeekData}
                activeWeekIndex={activeWeekIndex}
                onClose={() => setSelectedNode(null)}
                allWeeks={allWeeks}
                onSelectWeek={setActiveWeekIndex}
              />
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-4"
              style={{ minHeight: 300 }}
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: '#1E293B' }}
              >
                <Warehouse className="w-6 h-6 text-slate-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-500">No node selected</p>
                <p className="text-[10px] text-slate-600 mt-1 leading-relaxed">
                  Click any node on the map to view its inventory health for the selected week
                </p>
              </div>
              <div className="w-full space-y-1.5">
                {SITES.map(site => {
                  const status = siteStatusForWeek[site.id] || 'healthy'
                  const meta   = STATUS_META[status]
                  return (
                    <button
                      key={site.id}
                      onClick={() => setSelectedNode(site)}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl border border-transparent hover:border-slate-700 hover:bg-slate-800/50 transition-all text-left group"
                    >
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: site.type === 'Factory' ? '#F59E0B' : meta.color }} />
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-bold text-slate-400 group-hover:text-slate-200">{site.id}</span>
                        <span className="text-[9px] text-slate-600 ml-1.5">{site.city}</span>
                      </div>
                      <span className="text-[8px] font-bold uppercase tracking-wider" style={{ color: meta.color }}>{meta.label}</span>
                      <ChevronRight className="w-3 h-3 text-slate-700 group-hover:text-slate-500" />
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
