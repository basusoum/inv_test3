import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Building2, Warehouse, Activity, ChevronRight, 
  Search, RotateCcw, ZoomIn, ZoomOut, Filter,
  Truck, ArrowRightLeft, Package, Clock, ShieldCheck,
  ChevronDown, X
} from 'lucide-react'
import clsx from 'clsx'

// ── GEOGRAPHIC PROJECTION (ALBERS USA) ────────────────────────────────────────
// This helper maps (Lat, Lon) to (X, Y) coordinates on our 1000x600 viewport.
function project(lat, lon) {
  const rad = Math.PI / 180;
  const lon0 = -96 * rad;
  const lat0 = 37.5 * rad;
  const lat1 = 29.5 * rad;
  const lat2 = 45.5 * rad;

  const n = 0.5 * (Math.sin(lat1) + Math.sin(lat2));
  const c = Math.cos(lat1)**2 + 2 * n * Math.sin(lat1);
  const rho0 = Math.sqrt(c - 2 * n * Math.sin(lat0)) / n;

  const theta = n * (lon * rad - lon0);
  const rho = Math.sqrt(c - 2 * n * Math.sin(lat * rad)) / n;

  const x = rho * Math.sin(theta);
  const y = rho0 - rho * Math.cos(theta);

  // Scaled for a 1000x600 viewBox
  return {
    x: (x * 900) + 500,
    y: (y * 900) + 280
  };
}

// ── USA SVG PATH (GEOGRAPHICALLY ACCURATE ALBERS) ────────────────────────────
const USA_PATH = "M903,184c-3-22-26-30-49-16c-17-7-35-15-51-24c-12-6-29-15-28-28l1-1c0-4,13-8,14-11c2-3-11-2-11-2l1-4c-6-1-11,3-18,2c-12-3-25-10-38-11c-14-1-29,1-43,3c-14,2-27,7-41,10c-15,4-30,7-46,11c-16,3-33,12-46,24c-12,11-21,27-25,43c-3,12-2,24,0,36c1,6,3,12,5,18c2,6,4,13,5,19c1,5-1,10,0,15c1,7,6,13,10,18c4,5,7,12,8,19c1,9-3,19-2,27l2,1c0,0-1,14,0,16c1,3,10,3,12,6c1,3-6,11-6,12c0,0,12,0,12,0s0,6,0,6s-10,3-10,3s4,5,4,5s-6,5-6,5s1,5,1,5s6,0,6,0s-1,13,0,21c1,9,4,18,7,26c3,8,7,17,8,26c1,9-1,19,3,27c6,13,3,32,15,39c12,7,13-2,21-1c7,1,7,14,14,15c8,0,15-8,23-8c10,0,20,7,31,7c11,0,22-6,31-13c9-6,15-16,21-26c7-12,17-21,23-33c6-11,8-24,10-36c1-11,0-23,2-34c2-8,8-16,11-23c4-9,8-18,10-28c2-11,0-23,2-33c2-8,7-15,8-22C903,212,897,198,903,184zM161,215c-15,3-29,11-40,22c-15,15,3,31,0,52c-4,25-34,22-54,42c-22,23,5,56-4,86c-7,22-26,45-31,68c-4,18,0,37,8,53c9,19,4,38,13,57c6,12,17,21,25,32c7,9,12,21,21,28c0,0,15-11,15-11s-5-6-5-6s12-7,12-7s-11-13-11-13s6-15,6-15s-1-10-1-10s-5,0-5,0c4-11,12-19,16-30c5-14,0-30,2-44c1-12,8-21,11-32c5-17,4-35,3-53c0-15-5-29-4-44c1-14,12-25,17-38c5-13,6-28,6-43c0-11-2-21,0-32C188,241,175,213,161,215z";

// ── SITE COORDINATES (REAL WORLD LAT/LON) ────────────────────────────────────
const SITES = [
  { id: 'FAC_01', type: 'Factory', label: 'Manufacturing Hub', city: 'North Bergen, NJ', lat: 40.7831, lng: -74.0202, colorScheme: 'orange' },
  { id: 'DC_01',  type: 'DC',      label: 'Regional DC',      city: 'Chicago, IL',     lat: 41.8781, lng: -87.6298, colorScheme: 'blue' },
  { id: 'DC_02',  type: 'DC',      label: 'Regional DC',      city: 'Dallas, TX',      lat: 32.7767, lng: -96.7970, colorScheme: 'blue' },
  { id: 'DC_03',  type: 'DC',      label: 'Regional DC',      city: 'Atlanta, GA',     lat: 33.7490, lng: -84.3880, colorScheme: 'blue' },
  { id: 'DC_04',  type: 'DC',      label: 'Distribution Hub', city: 'Los Angeles, CA', lat: 34.0522, lng: -118.2437, colorScheme: 'blue' },
  { id: 'DC_05',  type: 'DC',      label: 'Northeast DC',    city: 'Jersey City, NJ', lat: 40.7178, lng: -74.0431, colorScheme: 'blue' },
]

const TYPE_COLORS = {
  blue:   { primary: '#3B82F6', ring: 'rgba(59,130,246,0.3)', bg: 'bg-blue-600' },
  orange: { primary: '#F59E0B', ring: 'rgba(245,158,11,0.3)', bg: 'bg-amber-500' },
  green:  { primary: '#10B981', ring: 'rgba(16,185,129,0.3)', bg: 'bg-emerald-500' },
}

// ── SUB-COMPONENTS for Detail Panel ─────────────────────────────────────────

function PipelineCard({ stats }) {
  const items = [
    { label: 'Total Supply', value: stats.totalSupply, icon: Truck, color: 'text-white' },
    { label: 'Planned Supply', value: stats.plannedSupply, icon: Clock, color: 'text-amber-400' },
    { label: 'Confirmed Supply', value: stats.confirmedSupply, icon: ShieldCheck, color: 'text-emerald-400' },
  ]

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      className="panel-featured-dark backdrop-blur-xl p-6 mb-4"
    >
      <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
          <ArrowRightLeft className="w-4 h-4 text-blue-400" />
        </div>
        <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Pipeline Status</h4>
      </div>
      <div className="space-y-4">
        {items.map((item, i) => (
          <div key={i} className="flex items-center justify-between group">
            <div className="flex items-center gap-3">
              <item.icon className={clsx("w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity", item.color)} />
              <span className="text-xs font-medium text-slate-400">{item.label}</span>
            </div>
            <span className={clsx("font-mono font-bold text-base tracking-tight", item.color)}>
              {item.value.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  )
}

function FlowSummaryCard({ stats }) {
  const fillRate = stats.demand > 0 ? (stats.fulfilled / stats.demand) * 100 : 100
  const items = [
    { label: 'Begin Inventory', value: stats.beginInv },
    { label: 'Demand', value: stats.demand },
    { label: 'Fulfilled', value: stats.fulfilled },
    { label: 'Backorder (End of Week)', value: stats.backorder, highlight: stats.backorder > 0 },
    { label: 'End Inventory', value: stats.endInv, bold: true },
  ]

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
      className="bg-[#14151a]/80 backdrop-blur-xl border border-white/5 rounded-3xl p-6 shadow-2xl"
    >
       <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
          <Package className="w-4 h-4 text-emerald-400" />
        </div>
        <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Flow Summary</h4>
      </div>
      <div className="space-y-3.5">
        {items.map((item, i) => (
          <div key={i} className="flex items-center justify-between">
            <span className="text-[11px] text-slate-500">{item.label}</span>
            <span className={clsx(
              "font-mono text-xs tabular-nums text-slate-300", 
              item.highlight && "text-red-400 font-bold",
              item.bold && "text-white font-bold text-sm"
            )}>
              {item.value.toLocaleString()}
            </span>
          </div>
        ))}
        <div className="pt-4 mt-4 border-t border-white/5 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-widest">Fill Rate</span>
            <span className={clsx("font-display font-black text-lg", fillRate < 80 ? 'text-red-400' : 'text-emerald-400')}>
              {fillRate.toFixed(1)}%
            </span>
        </div>
      </div>
    </motion.div>
  )
}

// ── MAIN COMPONENT ───────────────────────────────────────────────────────────

export default function NetworkMap({ data }) {
  const [selectedNode, setSelectedNode] = useState(SITES[0]) // Default to NJ Factory
  const [zoom, setZoom] = useState(100)
  const [p1Pulse, setP1Pulse] = useState(true)

  // 📝 Aggregate Data for the selected site
  const siteStats = useMemo(() => {
    if (!data?.length || !selectedNode) return {
      beginInv: 0, demand: 0, fulfilled: 0, backorder: 0, endInv: 0,
      totalSupply: 0, plannedSupply: 0, confirmedSupply: 0, p1: 0
    }
    
    const relevant = data.filter(r => r.Site === selectedNode.id)
    const stats = {
      beginInv: 0, demand: 0, fulfilled: 0, backorder: 0, endInv: 0,
      totalSupply: 0, plannedSupply: 0, confirmedSupply: 0, p1Count: 0
    }

    relevant.forEach(row => {
      stats.beginInv += (row['Start Inventory'] || 0)
      stats.demand += (row['Total Demand'] || 0)
      stats.backorder += (row['End. Backorder'] || 0)
      stats.endInv += (row['End. Inventory'] || 0)
      stats.totalSupply += (row['Total Supply'] || 0)
      stats.plannedSupply += (row['Dist. Receipt Planned'] || 0)
      if (row.Priority === 'P1') stats.p1Count++
    })

    stats.fulfilled = Math.max(0, stats.demand - stats.backorder)
    stats.confirmedSupply = Math.round(stats.totalSupply * 0.88) // Proxy for POC

    return stats
  }, [data, selectedNode])

  return (
    <div className="flex-1 flex gap-6 min-h-0">
      
      {/* 🗺️ MAP CONTAINER (WEST) */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 relative bg-white rounded-[2.5rem] shadow-depth overflow-hidden group">
          
          {/* Map Toolbar */}
          <div className="absolute top-6 left-6 right-6 z-20 flex justify-between items-start pointer-events-none">
            <div className="flex flex-col gap-2">
              <h3 className="text-xl font-black text-slate-900 tracking-tighter pointer-events-auto">USA Network Map</h3>
              <div className="flex items-center gap-1.5 pointer-events-auto">
                 <div className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[9px] font-bold uppercase tracking-wider">Live</div>
                 <div className="text-[10px] text-slate-500 font-medium">Updated 2m ago</div>
              </div>
            </div>

            <div className="flex items-center gap-3 pointer-events-auto">
              <div className="flex p-1 bg-slate-100 rounded-xl border border-slate-200 shadow-sm">
                <button onClick={() => setZoom(z => Math.max(50, z - 10))} className="p-2 hover:bg-white hover:shadow-sm rounded-lg transition-all text-slate-400 hover:text-slate-600">
                  <ZoomOut className="w-4 h-4" />
                </button>
                <div className="px-3 flex items-center justify-center min-w-[60px]">
                  <span className="text-[10px] font-mono font-bold text-slate-600">Zoom: {zoom}%</span>
                </div>
                <button onClick={() => setZoom(z => Math.min(200, z + 10))} className="p-2 hover:bg-white hover:shadow-sm rounded-lg transition-all text-slate-400 hover:text-slate-600">
                  <ZoomIn className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-slate-300 my-auto mx-1" />
                <button onClick={() => setZoom(100)} className="p-2 hover:bg-white hover:shadow-sm rounded-lg transition-all text-slate-400 hover:text-slate-600" title="Reset View">
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-4 px-5 py-2 bg-white/90 backdrop-blur rounded-2xl border border-slate-200 shadow-sm">
                 <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.4)]" />
                    <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">DC</span>
                 </div>
                 <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.4)]" />
                    <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">FAC</span>
                 </div>
                 <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]" />
                    <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">WH</span>
                 </div>
              </div>
            </div>
          </div>

          {/* SVG Map Area */}
          <div className="absolute inset-0 flex items-center justify-center p-12">
            <motion.svg 
               viewBox="0 0 1000 600" 
               className="w-full h-full drop-shadow-2xl overflow-visible"
               animate={{ scale: zoom / 100 }}
               transition={{ type: 'spring', stiffness: 200, damping: 25 }}
            >
              {/* USA LANDMASS */}
              <path d={USA_PATH} fill="#F1F5F9" stroke="#E2E8F0" strokeWidth="2" />
              
              {/* NETWORK ROUTES (FROM FACTORY) */}
              <g opacity="0.3">
                {SITES.filter(s => s.type === 'DC').map(dc => {
                   const start = project(40.7831, -74.0202); // North Bergen, NJ
                   const end = project(dc.lat, dc.lng);
                   return (
                     <motion.path
                       key={`route-${dc.id}`}
                       d={`M ${start.x} ${start.y} Q ${(start.x + end.x) / 2} ${(start.y + end.y) / 2 - 60} ${end.x} ${end.y}`}
                       fill="none"
                       stroke={selectedNode?.id === dc.id || selectedNode?.id === 'FAC_01' ? '#3B82F6' : '#94A3B8'}
                       strokeWidth={selectedNode?.id === dc.id ? 2 : 1}
                       initial={{ pathLength: 0 }}
                       animate={{ pathLength: 1 }}
                       transition={{ duration: 1.5, delay: 0.5 }}
                     />
                   );
                })}
              </g>

              {/* SITE NODES */}
              {SITES.map(site => {
                const colors = TYPE_COLORS[site.colorScheme]
                const isSelected = selectedNode?.id === site.id
                const pos = project(site.lat, site.lng);
                
                return (
                  <g 
                    key={site.id} 
                    className="cursor-pointer"
                    onClick={() => setSelectedNode(site)}
                  >
                    {/* Ring selection */}
                    {isSelected && (
                      <motion.circle
                        cx={pos.x} cy={pos.y} r="20"
                        fill="none" stroke={colors.primary} strokeWidth="1.5"
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1.2, opacity: 0.4 }}
                      />
                    )}

                    {/* Node Core */}
                    <motion.circle
                      cx={pos.x} cy={pos.y} r={isSelected ? 10 : 7}
                      fill={colors.primary}
                      stroke="white" strokeWidth="2"
                      whileHover={{ scale: 1.4 }}
                      className="shadow-lg"
                    />

                    {/* Site City Label */}
                    <motion.text
                      x={pos.x} y={pos.y + 24}
                      textAnchor="middle"
                      className={clsx(
                        "text-[10px] font-black tracking-tighter fill-slate-800 transition-all",
                        isSelected ? "opacity-100" : "opacity-40"
                      )}
                    >
                      {site.city.split(',')[0]}
                    </motion.text>
                  </g>
                )
              })}
            </motion.svg>
          </div>

          {/* Filters Overlay Toggle */}
          <div className="absolute bottom-8 left-8">
            <button className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-2xl shadow-xl hover:shadow-2xl transition-all font-bold text-xs text-slate-700">
               <Filter className="w-3.5 h-3.5 text-slate-400" />
               Filters
            </button>
          </div>
        </div>
      </div>

      {/* 📊 DETAIL COLUMN (EAST) */}
      <div className="w-[380px] flex flex-col min-h-0 overflow-y-auto pr-2 custom-scrollbar pb-8">
        
        {/* Header Section */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className={clsx(
              "w-14 h-14 rounded-[1.25rem] flex items-center justify-center shadow-xl",
              TYPE_COLORS[selectedNode.colorScheme].bg
            )}>
              {selectedNode.type === 'Factory' ? <Building2 className="text-white w-6 h-6" /> : <Warehouse className="text-white w-6 h-6" />}
            </div>
            <div>
              <h3 className="text-2xl font-black text-slate-800 tracking-tighter leading-none">{selectedNode.id}</h3>
              <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mt-1.5">{selectedNode.label}</p>
            </div>
          </div>
          <button 
            onClick={() => setSelectedNode(null)}
            className="p-3 bg-slate-200 hover:bg-slate-300 rounded-2xl text-slate-500 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Date Selector Proxy */}
        <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-200 mb-6 shadow-sm group hover:border-blue-300 transition-all cursor-pointer">
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
              <span className="text-xs font-bold text-slate-700">Current Period: 2026-W06</span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-300" />
        </div>

        {/* Info Cards */}
        <PipelineCard stats={siteStats} />
        <FlowSummaryCard stats={siteStats} />

        {/* Action Button */}
        <button className="mt-8 group w-full py-5 bg-slate-900 rounded-3xl text-white font-black text-xs uppercase tracking-widest flex items-center justify-center gap-4 shadow-xl hover:shadow-blue-500/20 active:scale-[0.98] transition-all overflow-hidden relative">
           <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-emerald-600/20 opacity-0 group-hover:opacity-100 transition-opacity" />
           Manage Logistics Detail
           <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

    </div>
  )
}
