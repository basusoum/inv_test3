import { useState, useMemo, useEffect, Fragment } from 'react'
import { 
  Search, Building2, Warehouse, Table2, Download, X, Settings, 
  Filter, FileSpreadsheet, ChevronRight, ChevronLeft, ShieldAlert, Package, 
  Zap, Coins, TrendingUp, Info, ChevronDown, ChevronUp, Activity,
  Globe, Layout
} from 'lucide-react'
import clsx from 'clsx'
import Papa from 'papaparse'
import { motion, AnimatePresence } from 'framer-motion'
import DualRangeSlider from './DualRangeSlider'

const CAT = {
  Inv:    { bg: 'bg-amber-50/30',      text: 'text-amber-700',    accent: 'border-l-amber-400' },
  Demand: { bg: 'bg-rose-50/30',       text: 'text-rose-700',     accent: 'border-l-rose-400' },
  Supply: { bg: 'bg-emerald-50/30',    text: 'text-emerald-700',  accent: 'border-l-emerald-400' },
  Val:    { bg: 'bg-amber-50/30',      text: 'text-amber-700',    accent: 'border-l-amber-400' },
  '':     { bg: '',                    text: 'text-slate-500',    accent: 'border-l-slate-200' },
}

const PAGE_SIZES = [8, 12, 20, 50]

function formatVal(val, figureName) {
  if (val === '' || val === null || val === undefined) return '\u2014'
  const n = Number(val)
  if (isNaN(n)) return val
  if (figureName?.includes('%')) return (n * 100).toFixed(0) + '%'
  if (figureName?.includes('Price') || figureName?.includes('Value') || figureName?.includes('($)')) {
    return '$' + n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
  }
  if (Number.isInteger(n)) return n.toLocaleString()
  return n.toLocaleString(undefined, { maximumFractionDigits: 1 })
}

function formatWeekHeader(dateStr) {
  if (!dateStr || typeof dateStr !== 'string' || !dateStr.includes('-')) return dateStr
  try {
    const d = new Date(dateStr + 'T00:00:00')
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  } catch {
    return dateStr
  }
}

function getStatisticalStats(values) {
  if (!values || values.length === 0) return { mean: 0, stdDev: 0 };
  const nums = values.map(v => Number(v)).filter(n => !isNaN(n));
  if (nums.length === 0) return { mean: 0, stdDev: 0 };

  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  const variance = nums.reduce((sq, n) => sq + Math.pow(n - mean, 2), 0) / nums.length;
  const stdDev = Math.sqrt(variance);

  return { mean, stdDev };
}

const INITIAL_MODAL_FILTERS = {
  region: 'all',
  location: 'all',
  skuType: 'all',
  category: 'all',
  site: 'all',
  part: 'all',
  week: 'all',
  mstnRange: [0, 100],
  estnRange: [0, 100],
}

export default function AllocationTable({ data }) {
  const [skuFilter, setSkuFilter] = useState('all')
  const [siteFilter, setSiteFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [expandedBlocks, setExpandedBlocks] = useState(new Set())
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)
  
  // Data Filter View Modal State
  const [isDataModalOpen, setIsDataModalOpen] = useState(false)
  const [modalView, setModalView] = useState('settings') // 'settings' or 'preview'
  const [modalFilters, setModalFilters] = useState(INITIAL_MODAL_FILTERS)

  const { blocks, skus, regions, locations, skuTypes, siteMap, weekCols } = useMemo(() => {
    if (!data?.length) return { blocks: [], skus: [], siteMap: new Map(), weekCols: [] }

    const fixed = new Set([
      'SKU', 'Site ID', 'Site', 'Site Desc', 'Site Type', 'SKU Desc', 'Factory ID', 'Location', 'Region', 
      'SKU_Category', 'SKU Category', 'Category', 'SKU Importance', 'Unit Price', 'Value Impact', 'Lat', 'Long', 
      'Latitude', 'Longitude', 'DC_IDS', 'Common id', 'Figure Name', 'Category',
      'Alert_ID', 'Snapshot_Date', 'Week', 'Week_Index', 'Priority', 'Alert', 'Alert Type',
      'MSTN%', 'ESTN%', 'Shortage', 'Excess', 'Business Unit', 'RCA_Summary'
    ])
    const weekCols = Object.keys(data[0]).filter(k => !k.includes('_ID') && !fixed.has(k))

    const blockMap = new Map()
    const siteMap = new Map() // siteType -> Set of siteIds

    for (const row of data) {
      const figure = row['Figure Name']
      if (!figure) continue
      
      const siteId = row['Site ID'] || row['Site']
      const type = row['Site Type'] || 'DC'
      const key = `${row.SKU}|${siteId}`
      
      if (!blockMap.has(key)) {
        // Robust metadata extraction
        const getVal = (r, keys, fallback) => {
          for (const k of keys) {
            if (r[k] !== undefined && r[k] !== null && r[k] !== '') return r[k];
          }
          return fallback;
        };

        blockMap.set(key, {
          sku: row.SKU, 
          site: siteId,
          siteType: type,
          region:   getVal(row, ['Region', 'region', 'REGION'], 'Midwest'),
          location: getVal(row, ['Location', 'location', 'LOCATION'], 'Chicago'),
          category: getVal(row, ['Category', 'category', 'CATEGORY'], 'Standard'),
          skuType:  getVal(row, ['SKU_Category', 'sku_category', 'Category', 'category'], 'C'),
          rows: [],
        })
      }
      blockMap.get(key).rows.push(row)

      if (!siteMap.has(type)) siteMap.set(type, new Set())
      siteMap.get(type).add(siteId)
    }

    const blocks = [...blockMap.values()]
    return {
      blocks,
      skus: [...new Set(blocks.map(b => b.sku))].sort(),
      regions: [...new Set(blocks.map(b => b.region))].sort(),
      locations: [...new Set(blocks.map(b => b.location))].sort(),
      skuTypes: [...new Set(blocks.map(b => b.skuType))].sort(),
      siteMap,
      weekCols,
    }
  }, [data])

  const availableSites = useMemo(() => {
    if (typeFilter === 'all') {
      const all = new Set()
      siteMap.forEach(s => s.forEach(id => all.add(id)))
      return [...all].sort()
    }
    return [...(siteMap.get(typeFilter) || [])].sort()
  }, [siteMap, typeFilter])

  const filtered = useMemo(() => {
    return blocks
      .filter(b => {
        if (skuFilter !== 'all' && b.sku !== skuFilter) return false
        if (siteFilter !== 'all' && b.site !== siteFilter) return false
        if (typeFilter !== 'all' && b.siteType.toLowerCase() !== typeFilter.toLowerCase()) return false
        if (search) {
          const s = search.toLowerCase()
          return b.sku.toLowerCase().includes(s) ||
                 b.site.toLowerCase().includes(s)
        }
        return true
      })
      .sort((a, b) => {
        if (a.sku !== b.sku) return a.sku.localeCompare(b.sku)
        const aIsFactory = a.siteType === 'Factory' ? 0 : 1
        const bIsFactory = b.siteType === 'Factory' ? 0 : 1
        if (aIsFactory !== bIsFactory) return aIsFactory - bIsFactory
        return a.site.localeCompare(b.site)
      })
  }, [blocks, skuFilter, siteFilter, typeFilter, search])

  // DYNAMIC MODAL OPTIONS - CASCADING FILTERS
  const modalOptions = useMemo(() => {
    // 1. Function to filter blocks based on all selections EXCEPT the current one
    const getOptions = (targetName) => {
      let filtered = blocks;
      Object.entries(modalFilters).forEach(([name, val]) => {
        if (name === targetName || val === 'all' || !val) return;
        if (name === 'skuType')     filtered = filtered.filter(b => b.siteType === val);
        if (name === 'region')      filtered = filtered.filter(b => b.region === val);
        if (name === 'location')    filtered = filtered.filter(b => b.location === val);
        if (name === 'category')    filtered = filtered.filter(b => b.category === val);
        if (name === 'site')        filtered = filtered.filter(b => b.site === val);
        if (name === 'part')        filtered = filtered.filter(b => b.sku === val);
      });
      
      // 2. Extract unique sorted values
      if (targetName === 'skuType')  return ['Factory', 'DC'];
      if (targetName === 'region')   return [...new Set(filtered.map(b => b.region))].filter(Boolean).sort();
      if (targetName === 'location') return [...new Set(filtered.map(b => b.location))].filter(Boolean).sort();
      if (targetName === 'category') return [...new Set(filtered.map(b => b.category))].filter(Boolean).sort();
      if (targetName === 'site')     return [...new Set(filtered.map(b => b.site))].filter(Boolean).sort();
      if (targetName === 'part')     return [...new Set(filtered.map(b => b.sku))].filter(Boolean).sort();
      return [];
    };

    return {
      skuTypes:  getOptions('skuType'),
      regions:   getOptions('region'),
      locations: getOptions('location'),
      categories: getOptions('category'),
      sites:     getOptions('site'),
      parts:     getOptions('part'),
    };
  }, [blocks, modalFilters]);

  // AUTO-RESET DEPENDENT FILTERS
  useEffect(() => {
    setModalFilters(prev => {
      const next = { ...prev };
      let changed = false;

      if (prev.region !== 'all' && !modalOptions.regions.includes(prev.region)) {
        next.region = 'all'; changed = true;
      }
      if (prev.location !== 'all' && !modalOptions.locations.includes(prev.location)) {
        next.location = 'all'; changed = true;
      }
      if (prev.category !== 'all' && !modalOptions.categories.includes(prev.category)) {
        next.category = 'all'; changed = true;
      }
      if (prev.site !== 'all' && !modalOptions.sites.includes(prev.site)) {
        next.site = 'all'; changed = true;
      }
      if (prev.part !== 'all' && !modalOptions.parts.includes(prev.part)) {
        next.part = 'all'; changed = true;
      }

      return changed ? next : prev;
    });
  }, [modalOptions]);

  useEffect(() => {
    setPage(1)
    if (typeFilter !== 'all' && siteFilter !== 'all') {
      const allowed = siteMap.get(typeFilter)
      if (allowed && !allowed.has(siteFilter)) {
        setSiteFilter('all')
      }
    }
  }, [typeFilter, skuFilter, siteFilter, search, siteMap])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pagedBlocks = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  )
  const pageStart = filtered.length === 0 ? 0 : ((safePage - 1) * pageSize) + 1
  const pageEnd = Math.min(safePage * pageSize, filtered.length)

  const handleDownloadCSV = async (rows, filename = 'inventory_data') => {
    if (!rows || rows.length === 0) return
    const csv = Papa.unparse(rows)
    const csvData = "\ufeff" + csv
    const datedFilename = `${filename}_${new Date().toISOString().slice(0,10)}.csv`

    // 1. Try Modern File System Access API (often bypasses corporate GUID renaming)
    if (window.showSaveFilePicker) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: datedFilename,
          types: [{
            description: 'CSV File',
            accept: { 'text/csv': ['.csv'] },
          }],
        });
        const writable = await handle.createWritable();
        await writable.write(csvData);
        await writable.close();
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.warn('FilePicker failed, trying fallback...', err);
      }
    }

    // 2. Fallback to standard download
    try {
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' })
      if (window.navigator && window.navigator.msSaveBlob) {
        window.navigator.msSaveBlob(blob, datedFilename)
        return
      }
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = datedFilename
      link.style.visibility = 'hidden'
      link.style.position = 'absolute'
      document.body.appendChild(link)
      link.click()
      setTimeout(() => {
        document.body.removeChild(link)
        window.URL.revokeObjectURL(url)
      }, 1000)
    } catch (err) {
      console.error('Download failed:', err)
      alert("Security policy blocked the download.")
    }
  }

  const toggleBlock = (key) => {
    setExpandedBlocks(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  const summaryKpis = useMemo(() => {
    if (filtered.length === 0) return { skus: 0, sites: 0, avgMstn: '0%', impact: '$0' };
    const uniqueSkus = new Set(filtered.map(b => b.sku));
    const uniqueSites = new Set(filtered.map(b => b.site));
    let totalMstn = 0; let mstnCount = 0; let totalImpact = 0;
    filtered.forEach(b => {
      const mstnRow = b.rows.find(r => r['Figure Name'] === 'MSTN%');
      const impactRow = b.rows.find(r => r['Figure Name'] === 'Value Impact');
      if (mstnRow) weekCols.forEach(w => {
        const v = Number(mstnRow[w]); if (!isNaN(v)) { totalMstn += v; mstnCount++; }
      });
      if (impactRow) weekCols.forEach(w => {
        const v = Number(impactRow[w]); if (!isNaN(v)) totalImpact += v;
      });
    });
    return {
      skus: uniqueSkus.size,
      sites: uniqueSites.size,
      avgMstn: mstnCount > 0 ? (totalMstn / mstnCount * 100).toFixed(1) + '%' : '0%',
      impact: totalImpact > 1000000 ? '$' + (totalImpact/1000000).toFixed(1) + 'M' : '$' + (totalImpact/1000).toFixed(0) + 'K'
    };
  }, [filtered, weekCols]);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 font-funnel bg-white">
      {/* Simplified Page Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shadow-lg">
             <Layout className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="text-xl font-black text-[#0F172A] tracking-tight">Allocation Table</h2>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
              {filtered.length} of {blocks.length} SKU-Site blocks
            </p>
          </div>
        </div>
      </div>

      {/* Control Bar */}
      <div className="flex items-center gap-3 mb-6 p-2 bg-slate-50/50 rounded-2xl border border-slate-100">
        <div className="relative flex-1 max-w-sm group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-amber-500 transition-colors" />
          <input
            type="text"
            placeholder="Search SKU, site, description..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 focus:outline-none focus:border-amber-400 focus:ring-4 focus:ring-amber-50 transition-all placeholder:text-slate-400"
          />
        </div>
        
        <div className="flex items-center gap-2">
           <div className="relative">
             <select 
               value={typeFilter} 
               onChange={e => { setTypeFilter(e.target.value); setSiteFilter('all'); }}
               className="pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-[11px] font-black text-slate-700 focus:outline-none focus:border-amber-400 transition-all appearance-none cursor-pointer min-w-[140px]"
             >
               <option value="all">All Site Types</option>
               <option value="Factory">Factory</option>
               <option value="DC">DC</option>
             </select>
             <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
           </div>
           
           <div className="relative">
             <select 
               value={siteFilter} 
               onChange={e => setSiteFilter(e.target.value)}
               className="pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-[11px] font-black text-slate-700 focus:outline-none focus:border-amber-400 transition-all appearance-none cursor-pointer min-w-[140px]"
             >
               <option value="all">All Sites ({availableSites.length})</option>
               {availableSites.map(s => <option key={s} value={s}>{s}</option>)}
             </select>
             <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
           </div>

           <div className="relative">
             <select 
               value={skuFilter} 
               onChange={e => setSkuFilter(e.target.value)}
               className="pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-[11px] font-black text-slate-700 focus:outline-none focus:border-amber-400 transition-all appearance-none cursor-pointer min-w-[140px]"
             >
               <option value="all">All SKUs ({skus.length})</option>
               {skus.map(s => <option key={s} value={s}>{s}</option>)}
             </select>
             <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
           </div>
        </div>

        {(search || skuFilter !== 'all' || siteFilter !== 'all' || typeFilter !== 'all') && (
          <button
            onClick={() => { setSearch(''); setSkuFilter('all'); setSiteFilter('all'); setTypeFilter('all'); setPage(1); }}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[10px] font-black text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 transition-all ml-1"
          >
            <X className="w-3.5 h-3.5" /> RESET
          </button>
        )}

        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={() => { setIsDataModalOpen(true); setModalView('settings'); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[11px] font-black text-amber-600 bg-amber-50 border border-amber-200 hover:bg-amber-100 transition-all shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Data filter view
          </button>
          <button 
             onClick={() => handleDownloadCSV(filtered.flatMap(b => b.rows))}
             className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[11px] font-black text-white bg-slate-800 hover:bg-slate-900 transition-all shadow-sm"
          >
             <Download className="w-4 h-4 text-amber-400" />
             EXPORT ALL
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">
        <span>
          {filtered.length === 0
            ? 'No blocks found'
            : `${pageStart}-${pageEnd} of ${filtered.length.toLocaleString()} SKU-SITE Blocks`}
        </span>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span>Show</span>
            {PAGE_SIZES.map(size => (
              <button
                key={size}
                onClick={() => { setPageSize(size); setPage(1) }}
                className={clsx(
                  'px-3 py-1 rounded-lg border transition-all',
                  size === pageSize ? 'bg-[#0F172A] border-[#0F172A] text-white' : 'bg-white border-slate-200 text-slate-500 hover:border-amber-400'
                )}
              >
                {size}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 border-l border-slate-100 pl-4 ml-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:border-amber-400 disabled:opacity-30 disabled:hover:border-slate-200 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-slate-900 mx-1">{safePage} <span className="text-slate-300">/</span> {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:border-amber-400 disabled:opacity-30 disabled:hover:border-slate-200 transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto max-h-[calc(100vh-280px)] custom-scrollbar">
          <table className="w-full text-[11px] border-collapse">
            <thead className="sticky top-0 z-30">
              <tr className="bg-[#0F172A] border-b border-slate-800">
                <th className="sticky left-0 z-40 px-6 py-4 text-left font-black text-white uppercase tracking-[0.2em] text-[9px] min-w-[200px] border-b border-slate-800 bg-[#0F172A] shadow-[2px_0_10px_rgba(0,0,0,0.2)]">
                  Figure Name
                </th>
                {weekCols.map((w, idx) => (
                  <th key={w} className="px-4 py-4 text-right font-black uppercase tracking-[0.1em] text-[9px] whitespace-nowrap min-w-[90px] border-b border-slate-800">
                    <div className="text-amber-400">Week {idx + 1}</div>
                    <div className="text-slate-400 font-bold mt-0.5">{formatWeekHeader(w)}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pagedBlocks.map((block) => {
                const key = `${block.sku}|${block.site}`
                const isExpanded = expandedBlocks.has(key)
                const isFactory = block.siteType === 'Factory'

                // Statistical thresholds for color cohorts
                const shortageRow = block.rows.find(r => r['Figure Name'] === 'Shortage')
                const excessRow = block.rows.find(r => r['Figure Name'] === 'Excess')
                const oosValRow = block.rows.find(r => r['Figure Name'] === 'Out of stock Value($)')
                const excValRow = block.rows.find(r => r['Figure Name'] === 'Excess and over($)')

                const stats = {
                  'Shortage': shortageRow ? getStatisticalStats(weekCols.map(w => shortageRow[w])) : null,
                  'Excess': excessRow ? getStatisticalStats(weekCols.map(w => excessRow[w])) : null,
                  'Out of stock Value($)': oosValRow ? getStatisticalStats(weekCols.map(w => oosValRow[w])) : null,
                  'Excess and over($)': excValRow ? getStatisticalStats(weekCols.map(w => excValRow[w])) : null
                }

                return (
                  <Fragment key={key}>
                    {/* Block Header Row */}
                    <tr
                      className={clsx(
                        'cursor-pointer transition-all duration-300 group select-none',
                        isFactory ? 'bg-amber-50/40 hover:bg-amber-50/80' : 'bg-slate-50/40 hover:bg-slate-50/80'
                      )}
                      onClick={() => toggleBlock(key)}
                    >
                      <td colSpan={1 + weekCols.length} className="px-6 py-3 border-y border-slate-100/50">
                        <div className="flex items-center justify-between group-hover:translate-x-1 transition-transform duration-300">
                          <div className="flex items-center gap-4">
                            <div className={clsx(
                              'w-8 h-8 rounded-xl flex items-center justify-center shadow-sm',
                              isFactory ? 'bg-amber-100 text-amber-600' : 'bg-slate-200 text-slate-600'
                            )}>
                              {isFactory ? <Building2 className="w-4 h-4" /> : <Warehouse className="w-4 h-4" />}
                            </div>
                            <div className="flex items-baseline gap-2">
                              <span className="font-black text-sm text-slate-800 tracking-tight">{block.sku}</span>
                              <span className="text-[10px] font-black text-slate-300">@</span>
                              <span className="font-bold text-xs text-slate-500 uppercase tracking-wider">{block.site}</span>
                            </div>
                             <span className={clsx(
                              'text-[8px] font-black px-2 py-0.5 rounded-lg uppercase tracking-[0.1em] border shadow-sm flex items-center gap-1',
                              isFactory ? 'bg-amber-400 border-amber-500 text-white' : 'bg-slate-800 border-slate-900 text-slate-100'
                            )}>
                              {block.siteType}
                              <ChevronDown className={clsx("w-3 h-3 transition-transform duration-300", isExpanded && "rotate-180")} />
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-3">
                             <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                               {isExpanded ? 'Click to hide' : 'Click to expand details'}
                             </span>
                             <div className={clsx(
                                'w-6 h-6 rounded-lg flex items-center justify-center transition-all duration-300',
                                isExpanded ? 'bg-amber-400 text-white rotate-180' : 'bg-slate-100 text-slate-400'
                             )}>
                               <ChevronDown className="w-4 h-4" />
                             </div>
                          </div>
                        </div>
                      </td>
                    </tr>

                    {/* Figure Rows with Animation */}
                    <AnimatePresence initial={false}>
                    {isExpanded && block.rows
                      .filter(row => row['Figure Name'] !== 'MSTN Thresold' && row['Figure Name'] !== 'ESTN Thresold')
                      .map((row, ri) => {
                      const cat = row.Category || ''
                      const s = CAT[cat] || CAT['']
                      const figureName = row['Figure Name'] || ''
                      const isKeyMetric = (figureName === 'MSTN%' || figureName === 'ESTN%')
                      
                      return (
                        <motion.tr
                          key={`${key}-${ri}`}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className={clsx(
                            'transition-colors hover:bg-slate-50/50 group/row',
                            isKeyMetric ? 'bg-amber-50/30' : '',
                            'border-l-4',
                            isKeyMetric ? 'border-l-amber-400' : s.accent
                          )}
                        >
                          <td className={clsx(
                            'sticky left-0 z-10 px-6 py-2 font-black whitespace-nowrap text-[10px] border-b border-slate-50',
                            isKeyMetric ? 'text-amber-700 uppercase tracking-widest' : s.text
                          )} style={{ background: isKeyMetric ? '#FFFBEB' : '#FFFFFF' }}>
                            {figureName}
                          </td>
                          {weekCols.map(w => {
                            const raw = row[w]
                            const formatted = formatVal(raw, figureName)
                            const num = Number(raw)
                            const isNeg = !isNaN(num) && num < 0
                            const isZero = num === 0

                            let overrideColor = null
                            if (figureName === 'Value Impact' && !isZero) {
                              const sRow = block.rows.find(r => r['Figure Name'] === 'Shortage')
                              const eRow = block.rows.find(r => r['Figure Name'] === 'Excess')
                              if (sRow && Number(sRow[w]) > 0) overrideColor = 'text-rose-500 font-bold'
                              else if (eRow && Number(eRow[w]) > 0) overrideColor = 'text-amber-600 font-bold'
                            }

                            let cohortText = null
                            const sObj = stats[figureName]
                            if (sObj && !isZero) {
                              const { mean, stdDev } = sObj
                              if (stdDev > 0) {
                                const zScore = (num - mean) / stdDev
                                if (zScore > 3) cohortText = 'text-rose-600 font-black'
                                else if (zScore > 1.5) cohortText = 'text-amber-600 font-black'
                              } else if (num > mean) cohortText = 'text-rose-600 font-black'
                            }

                            return (
                              <td key={w} className={clsx(
                                'px-4 py-2 text-right tabular-nums font-bold text-[10px] transition-all duration-300 border-b border-slate-50',
                                isKeyMetric
                                  ? 'text-amber-700/90'
                                  : (cohortText || overrideColor || (isNeg ? 'text-rose-400' : isZero ? 'text-slate-300' : 'text-slate-600'))
                              )}>
                                {formatted}
                              </td>
                            )
                          })}
                        </motion.tr>
                      )
                    })}
                    </AnimatePresence>
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Filter View Modal */}
      <AnimatePresence>
      {isDataModalOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md"
        >
          <motion.div 
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-[0_32px_120px_-20px_rgba(0,0,0,0.3)] overflow-hidden flex flex-col max-h-[90vh] border border-white/20"
          >
            {/* Modal Header */}
            <div className="bg-[#0F172A] px-10 py-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-400 flex items-center justify-center shadow-lg shadow-amber-900/20 text-[#0F172A]">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white tracking-tight">Data Settings</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Configure your analysis scope</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setIsDataModalOpen(false)
                  setModalFilters(INITIAL_MODAL_FILTERS)
                  setModalView('settings')
                }}
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all group"
              >
                <X className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-10 custom-scrollbar">
              {modalView === 'settings' ? (
                <div className="space-y-8">
                  <div className="grid grid-cols-2 gap-x-10 gap-y-6">
                    {/* Interconnected Filters */}
                    {[
                      { label: "Site type", val: modalFilters.skuType, key: "skuType", options: modalOptions.skuTypes, display: "Site Types" },
                      { label: "Region", val: modalFilters.region, key: "region", options: modalOptions.regions, display: "Regions" },
                      { label: "Location", val: modalFilters.location, key: "location", options: modalOptions.locations, display: "Locations" },
                      { label: "Sku category", val: modalFilters.category, key: "category", options: modalOptions.categories, display: "SKU Categories" },
                      { label: "Sku site", val: modalFilters.site, key: "site", options: modalOptions.sites, display: "SKU Sites" },
                      { label: "Sku", val: modalFilters.part, key: "part", options: modalOptions.parts, display: "SKUs" }
                    ].map((f) => (
                      <div key={f.key} className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{f.label}</label>
                        <select 
                          value={f.val}
                          onChange={e => setModalFilters(prev => ({...prev, [f.key]: e.target.value}))}
                          className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 text-xs font-black text-[#0F172A] focus:bg-white focus:border-amber-400 focus:ring-4 focus:ring-amber-50 outline-none transition-all shadow-sm"
                        >
                          <option value="all">All {f.display}</option>
                          {f.options.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                    ))}

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Week</label>
                      <select 
                        value={modalFilters.week}
                        onChange={e => setModalFilters(prev => ({...prev, week: e.target.value}))}
                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 text-xs font-black text-[#0F172A] focus:bg-white focus:border-amber-400 focus:ring-4 focus:ring-amber-50 outline-none transition-all shadow-sm"
                      >
                        <option value="all">All Weeks</option>
                        {weekCols.map((w, idx) => <option key={w} value={w}>Week {idx + 1} ({formatWeekHeader(w)})</option>)}
                      </select>
                    </div>
                    
                    <div className="col-span-2 pt-4 pb-1 border-b border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em]">Risk & Metric Thresholds</span>
                      <ShieldAlert className="w-4 h-4 text-amber-200" />
                    </div>

                    <div className="col-span-2 grid grid-cols-2 gap-x-16 gap-y-2 p-6 bg-slate-50/50 rounded-3xl border border-slate-100 shadow-inner">
                      <DualRangeSlider 
                        label="Select MSTN Range"
                        initialMin={modalFilters.mstnRange[0]}
                        initialMax={modalFilters.mstnRange[1]}
                        onChange={([min, max]) => setModalFilters(prev => ({...prev, mstnRange: [min, max]}))}
                      />
                      <DualRangeSlider 
                        label="Select ESTN Range"
                        initialMin={modalFilters.estnRange[0]}
                        initialMax={modalFilters.estnRange[1]}
                        onChange={([min, max]) => setModalFilters(prev => ({...prev, estnRange: [min, max]}))}
                      />
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 pt-10">
                    <button 
                      onClick={() => setModalView('preview')}
                      className="bg-[#FFB800] hover:bg-amber-500 text-[#0F172A] font-black py-2.5 px-10 rounded-xl shadow-lg shadow-amber-100 transition-all text-xs"
                    >
                      OK
                    </button>
                    <button 
                      onClick={() => setIsDataModalOpen(false)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-8 rounded-xl transition-all text-xs"
                    >
                      Cancel
                    </button>
                    <button 
                       className="border border-slate-200 text-slate-400 font-bold py-2.5 px-8 rounded-xl transition-all text-xs"
                       onClick={() => {}}
                    >
                      Help
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col h-full animate-in slide-in-from-right-4 duration-500">
                  {/* Data Preview View */}
                  {(() => {
                    const flattened = []
                    for (const b of blocks) {
                      if (modalFilters.region !== 'all' && b.region !== modalFilters.region) continue
                      if (modalFilters.location !== 'all' && b.location !== modalFilters.location) continue
                      if (modalFilters.category !== 'all' && b.category !== modalFilters.category) continue
                      if (modalFilters.skuType !== 'all' && b.siteType !== modalFilters.skuType) continue
                      if (modalFilters.site !== 'all' && b.site !== modalFilters.site) continue
                      if (modalFilters.part !== 'all' && b.sku !== modalFilters.part) continue

                      for (const week of weekCols) {
                        if (modalFilters.week !== 'all' && week !== modalFilters.week) continue
                        const rowData = { SKU: b.sku, Site: b.site, 'Site Type': b.siteType, Week: week }
                        for (const r of b.rows) rowData[r['Figure Name']] = r[week]

                        const mstn = Math.round(Number(rowData['MSTN%'] || 0) * 100)
                        if (mstn < modalFilters.mstnRange[0] || mstn > modalFilters.mstnRange[1]) continue
                        const estn = Math.round(Number(rowData['ESTN%'] || 0) * 100)
                        if (estn < modalFilters.estnRange[0] || estn > modalFilters.estnRange[1]) continue
                        flattened.push(rowData)
                      }
                    }

                    return (
                      <>
                        <div className="flex items-center justify-between mb-6 pb-6 border-b border-slate-100">
                          <div className="flex items-center gap-4">
                            <button 
                              onClick={() => setModalView('settings')}
                              className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 hover:bg-amber-100 hover:text-amber-600 flex items-center justify-center transition-all"
                            >
                              <ChevronRight className="w-5 h-5 rotate-180" />
                            </button>
                            <div>
                               <h4 className="text-base font-black text-[#0F172A] tracking-tight">Data Preview</h4>
                               <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest">{flattened.length} records processed</p>
                            </div>
                          </div>
                          <button 
                              className="flex items-center gap-2 px-6 py-3 bg-[#0F172A] hover:bg-slate-800 text-white text-[10px] font-black rounded-2xl transition-all shadow-lg shadow-slate-200"
                              onClick={() => handleDownloadCSV(flattened)}
                           >
                             <Download className="w-4 h-4 text-amber-400" />
                             DOWNLOAD CSV
                           </button>
                        </div>

                        <div className="flex-1 overflow-auto rounded-[1.5rem] border border-slate-100 bg-white shadow-inner">
                          {flattened.length === 0 ? (
                            <div className="h-64 flex flex-col items-center justify-center text-slate-300 gap-3">
                              <Settings className="w-12 h-12 opacity-10 animate-spin-slow" />
                              <span className="text-[11px] font-black uppercase tracking-widest">No matching records</span>
                            </div>
                          ) : (
                            <table className="w-full text-[10px] text-left border-collapse table-fixed">
                              <thead className="bg-[#0F172A] border-b border-white/10 sticky top-0 z-30">
                                <tr>
                                  <th className="px-6 py-4 text-left font-black text-white uppercase tracking-[0.2em] text-[9px] w-[40%]">Sku @ Site</th>
                                  <th className="px-6 py-4 text-center font-black text-amber-500 uppercase tracking-[0.2em] text-[9px] w-[30%]">Service Metrics</th>
                                  <th className="px-6 py-4 text-right font-black text-amber-500 uppercase tracking-[0.2em] text-[9px] w-[30%]">Value Impact</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-50">
                                {flattened.slice(0, 50).map((r, i) => (
                                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4 truncate">
                                       <div className="font-black text-[#0F172A] truncate" title={r.SKU}>{r.SKU}</div>
                                       <div className="text-[9px] text-slate-500 font-bold uppercase tracking-wider truncate" title={`${r.Site} • ${r.Week}`}>
                                         {r.Site} • {r.Week}
                                       </div>
                                    </td>
                                    <td className="px-6 py-4">
                                       <div className="flex flex-col items-center gap-1">
                                          <div className="flex items-center gap-4 w-max">
                                             <span className="text-slate-400 font-bold uppercase text-[9px] w-9 text-right">MSTN:</span>
                                             <span className={`font-black text-[11px] w-12 ${Number(r['MSTN%']) < 0.5 ? 'text-rose-500' : 'text-emerald-600'}`}>
                                               {formatVal(r['MSTN%'], 'MSTN%')}
                                             </span>
                                          </div>
                                          <div className="flex items-center gap-4 w-max">
                                             <span className="text-slate-400 font-bold uppercase text-[9px] w-9 text-right">ESTN:</span>
                                             <span className={`font-black text-[11px] w-12 ${Number(r['ESTN%']) > 0.1 ? 'text-amber-600' : 'text-slate-600'}`}>
                                               {formatVal(r['ESTN%'], 'ESTN%')}
                                             </span>
                                          </div>
                                       </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                       <div className="font-black text-[#0F172A] text-[12px]">{formatVal(r['Out of stock Value($)'], 'Value')}</div>
                                       <div className="text-[9px] text-slate-400 font-bold uppercase tracking-tight">Shortage Value</div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </div>
                        <div className="mt-6 flex items-center justify-center gap-2">
                           <div className="h-1 w-1 rounded-full bg-slate-300" />
                           <span className="text-[9px] text-slate-400 font-bold uppercase tracking-[0.2em]">
                             {flattened.length > 50 ? `Showing first 50 of ${flattened.length} rows` : "Preview complete"}
                           </span>
                           <div className="h-1 w-1 rounded-full bg-slate-300" />
                        </div>
                      </>
                    )
                  })()}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  )
}
