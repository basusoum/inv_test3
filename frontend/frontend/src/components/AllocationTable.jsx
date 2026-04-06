import { useState, useMemo, useEffect, Fragment } from 'react'
import { Search, Building2, Warehouse, Table2, Download, X, Settings, Filter, FileSpreadsheet, ChevronRight, ShieldAlert, Package, Zap, Coins, TrendingUp } from 'lucide-react'
import clsx from 'clsx'

const CAT = {
  Inv:    { bg: 'bg-gold/[0.04]',   text: 'text-blue-600/80',   accent: 'border-l-gold/20' },
  Demand: { bg: 'bg-copper/[0.04]', text: 'text-orange-500/80', accent: 'border-l-copper/20' },
  Supply: { bg: 'bg-sage/[0.04]',   text: 'text-green-600/80',   accent: 'border-l-sage/20' },
  Val:    { bg: 'bg-purple-500/[0.03]', text: 'text-purple-600/80', accent: 'border-l-purple-300' },
  '':     { bg: '',                  text: 'text-slate-500',  accent: 'border-l-slate-300' },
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

export default function AllocationTable({ data }) {
  const [skuFilter, setSkuFilter] = useState('all')
  const [siteFilter, setSiteFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [collapsedBlocks, setCollapsedBlocks] = useState(new Set())
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)
  
  // Data Filter View Modal State
  const [isDataModalOpen, setIsDataModalOpen] = useState(false)
  const [modalView, setModalView] = useState('settings') // 'settings' or 'preview'
  const [modalFilters, setModalFilters] = useState({
    region: 'all',
    location: 'all',
    skuType: 'all',
    site: 'all',
    part: 'all',
    week: 'all',
    shortageMin: '',
    shortageMax: '',
    excessMin: '',
    excessMax: '',
    oosValueMin: '',
    mstnFilter: 'all', // all, high, low
  })

  const { blocks, skus, regions, locations, skuTypes, siteMap, weekCols } = useMemo(() => {
    if (!data?.length) return { blocks: [], skus: [], siteMap: new Map(), weekCols: [] }

    const fixed = new Set([
      'SKU', 'Site ID', 'Site', 'Site Desc', 'Site Type', 'SKU Desc', 'Factory ID', 'Location', 'Region', 
      'SKU Category', 'SKU Importance', 'Unit Price', 'Value Impact', 'Lat', 'Long', 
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
        blockMap.set(key, {
          sku: row.SKU, 
          site: siteId,
          siteType: type,
          region: row.Region || row.region || 'Global',
          location: row.Location || row.location || 'Various',
          skuType: (row.SKU_Category || row.sku_category || row['SKU Category']) || 'Standard',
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
  }, [blocks, skuFilter, siteFilter, typeFilter, search, siteMap])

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

  const handleDownloadCSV = (rows) => {
    if (!rows.length) return
    const keys = Object.keys(rows[0])
    const csv = [keys.join(','), ...rows.map(r => keys.map(k => r[k] || '0').join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.setAttribute('hidden', '')
    a.setAttribute('href', url)
    a.setAttribute('download', `inventory_data_${new Date().toISOString().slice(0,10)}.csv`)
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const toggleBlock = (key) => {
    setCollapsedBlocks(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto">
      {/* Page Header */}
      <div className="mb-6 stagger stagger-1">
        <div className="flex items-center gap-3 mb-1">
          <Table2 className="w-5 h-5 text-blue-600 flex-shrink-0" />
          <div>
            <h2 className="text-2xl font-bold tracking-tight font-display text-slate-800">Allocation Table</h2>
            <p className="text-xs text-slate-600 mt-0.5 font-mono">
              POC Network Overview &mdash; {filtered.length} of {blocks.length} SKU-Site blocks
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-5 flex-wrap stagger stagger-2">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search SKU, site, description..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-dark"
          />
        </div>
        <select value={typeFilter} onChange={e => { setTypeFilter(e.target.value); setSiteFilter('all'); }} className="select-dark">
          <option value="all">All Site Types</option>
          <option value="Factory">Factory</option>
          <option value="DC">DC</option>
        </select>
        <select value={siteFilter} onChange={e => setSiteFilter(e.target.value)} className="select-dark">
          <option value="all">All Sites ({availableSites.length})</option>
          {availableSites.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={skuFilter} onChange={e => setSkuFilter(e.target.value)} className="select-dark">
          <option value="all">All SKUs ({skus.length})</option>
          {skus.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        {(search || skuFilter !== 'all' || siteFilter !== 'all' || typeFilter !== 'all') && (
          <button
            onClick={() => { setSearch(''); setSkuFilter('all'); setSiteFilter('all'); setTypeFilter('all'); setPage(1); }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-500 bg-red-50 border border-red-200 hover:bg-red-100/50 transition-colors ml-1"
          >
            Clear Filters
          </button>
        )}
        
        <button
          onClick={() => { setIsDataModalOpen(true); setModalView('settings'); }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-all ml-auto"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Data filter view
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 mb-3 text-[11px] font-mono text-slate-600 stagger stagger-3 flex-wrap">
        <span>
          {filtered.length === 0
            ? 'No blocks'
            : `${pageStart}-${pageEnd} of ${filtered.length.toLocaleString()} blocks`}
        </span>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="text-slate-500 text-[10px]">Show</span>
            {PAGE_SIZES.map(size => (
              <button
                key={size}
                onClick={() => { setPageSize(size); setPage(1) }}
                className={clsx(
                  'px-2 py-0.5 rounded text-[10px] border transition-all cursor-pointer',
                  size === pageSize ? 'border-blue-300 bg-gold/[0.06] text-blue-600 font-bold' : 'border-slate-200 text-slate-600 hover:text-slate-700'
                )}
              >
                {size}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className={clsx(
                'px-2 py-1 rounded-lg border transition-colors',
                safePage === 1 ? 'border-slate-100 text-slate-500 cursor-default' : 'border-slate-200 text-slate-700 hover:border-white/[0.12]'
              )}
            >
              Prev
            </button>
            <span className="px-1 text-slate-600">{safePage}/{totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className={clsx(
                'px-2 py-1 rounded-lg border transition-colors',
                safePage === totalPages ? 'border-slate-100 text-slate-500 cursor-default' : 'border-slate-200 text-slate-700 hover:border-white/[0.12]'
              )}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass overflow-hidden">
        <div className="overflow-x-auto max-h-[calc(100vh-220px)]">
          <table className="w-full text-[12px] border-collapse">
            <thead className="sticky top-0 z-30">
              <tr style={{ background: '#FFFFFF' }}>
                <th className="sticky left-0 z-40 px-4 py-3 text-left font-semibold text-slate-700 uppercase tracking-wider text-[10px] min-w-[200px] border-b border-slate-200" style={{ background: '#FFFFFF' }}>
                  Figure Name
                </th>
                {weekCols.map(w => (
                  <th key={w} className="px-3 py-3 text-right font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap min-w-[88px] border-b border-slate-200">
                    <div className="text-slate-700">{formatWeekHeader(w)}</div>
                    <div className="text-[9px] text-slate-500 font-normal mt-0.5">{w}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pagedBlocks.map((block) => {
                const key = `${block.sku}|${block.site}`
                const collapsed = collapsedBlocks.has(key)
                const isFactory = block.siteType === 'Factory'

                return (
                  <Fragment key={key}>
                    {/* Block Header */}
                    <tr
                      className={clsx(
                        'cursor-pointer transition-all duration-300',
                        isFactory
                          ? 'hover:bg-gold/[0.05]'
                          : 'hover:bg-copper/[0.04]'
                      )}
                      style={{ background: isFactory ? 'rgba(200,166,105,0.03)' : 'rgba(192,122,107,0.025)' }}
                      onClick={() => toggleBlock(key)}
                    >
                      <td colSpan={1 + weekCols.length} className="px-4 py-2.5" style={{ borderTop: `1px solid ${isFactory ? 'rgba(200,166,105,0.08)' : 'rgba(192,122,107,0.07)'}` }}>
                        <div className="flex items-center gap-3">
                          <div className={clsx(
                            'w-6 h-6 rounded-md flex items-center justify-center text-xs',
                            isFactory ? 'bg-gold/[0.1] text-blue-600/80' : 'bg-copper/[0.1] text-orange-500/80'
                          )}>
                            {isFactory ? <Building2 className="w-3.5 h-3.5" /> : <Warehouse className="w-3.5 h-3.5" />}
                          </div>
                          <span className="font-bold text-[13px] text-slate-700">{block.sku}</span>
                          <span className="text-slate-400">|</span>
                          <span className="font-medium text-slate-600">{block.site}</span>
                          <span className={clsx(
                            'text-[9px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider',
                            isFactory ? 'bg-gold/[0.08] text-blue-600/70' : 'bg-copper/[0.08] text-orange-500/70'
                          )}>
                            {block.siteType}
                          </span>
                          <svg className={clsx('w-4 h-4 text-slate-500 transition-transform', !collapsed && 'rotate-180')} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                          </svg>
                        </div>
                      </td>
                    </tr>

                    {/* Figure Rows */}
                    {!collapsed && block.rows.map((row, ri) => {
                      const cat = row.Category || ''
                      const s = CAT[cat] || CAT['']
                      const isEven = ri % 2 === 0
                      const figureName = row['Figure Name'] || ''
                      const isKeyMetric = (figureName === 'MSTN%' || figureName === 'ESTN%')
                      return (
                        <tr
                          key={ri}
                          className={clsx(
                            'border-b transition-colors hover:bg-white/[0.025]',
                            isKeyMetric
                              ? 'border-b-gold/15 bg-gold/[0.06]'
                              : 'border-b-white/[0.03]',
                            !isKeyMetric && s.bg,
                            'border-l-2',
                            isKeyMetric ? 'border-l-gold/40' : s.accent
                          )}
                          style={!isKeyMetric && !isEven ? undefined : (!isKeyMetric ? { background: 'rgba(255,255,255,0.01)' } : undefined)}
                        >
                          <td className={clsx(
                            'sticky left-0 z-10 px-4 py-[6px] font-medium whitespace-nowrap',
                            isKeyMetric ? 'text-blue-600 font-semibold' : s.text
                          )} style={{ background: isKeyMetric ? '#F8FAFC' : '#FFFFFF' }}>
                            {figureName}
                          </td>
                          {weekCols.map(w => {
                            const raw = row[w]
                            const formatted = formatVal(raw, figureName)
                            const num = Number(raw)
                            const isNeg = !isNaN(num) && num < 0
                            const isZero = num === 0

                            let overrideColor = null
                            if (figureName === 'Out of stock Value($)' && !isZero) {
                              overrideColor = 'text-red-500 font-bold'
                            } else if (figureName === 'Excess and over($)' && !isZero) {
                              overrideColor = 'text-amber-600 font-bold'
                            } else if (figureName === 'Value Impact' && !isZero) {
                              const sRow = block.rows.find(r => r['Figure Name'] === 'Shortage')
                              const eRow = block.rows.find(r => r['Figure Name'] === 'Excess')
                              if (sRow && Number(sRow[w]) > 0) overrideColor = 'text-red-500 font-bold'
                              else if (eRow && Number(eRow[w]) > 0) overrideColor = 'text-amber-600 font-bold'
                            }

                            return (
                              <td key={w} className={clsx(
                                'px-3 py-[6px] text-right tabular-nums font-mono text-[11px]',
                                isKeyMetric
                                  ? 'text-blue-600/90 font-semibold'
                                  : overrideColor ? overrideColor : (isNeg ? 'text-red-400' : isZero ? 'text-slate-500' : 'text-slate-700')
                              )}>
                                {formatted}
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Filter View Modal */}
      {isDataModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-200">
            {/* Modal Header */}
            <div className="bg-slate-100 px-6 py-4 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="bg-blue-600 p-1 rounded">
                  <FileSpreadsheet className="w-4 h-4 text-white" />
                </div>
                <h3 className="font-bold text-slate-800 tracking-tight">Data Settings</h3>
              </div>
              <button 
                onClick={() => setIsDataModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1 hover:bg-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {modalView === 'settings' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest ml-1">Region:</label>
                      <select 
                        value={modalFilters.region}
                        onChange={e => setModalFilters(prev => ({...prev, region: e.target.value}))}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none transition-shadow shadow-sm"
                      >
                        <option value="all">All Regions</option>
                        {regions.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest ml-1">Location:</label>
                      <select 
                        value={modalFilters.location}
                        onChange={e => setModalFilters(prev => ({...prev, location: e.target.value}))}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none transition-shadow shadow-sm"
                      >
                        <option value="all">All Locations</option>
                        {locations.map(l => <option key={l} value={l}>{l}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest ml-1">Sku type:</label>
                      <select 
                        value={modalFilters.skuType}
                        onChange={e => setModalFilters(prev => ({...prev, skuType: e.target.value}))}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none transition-shadow shadow-sm"
                      >
                        <option value="all">All SKU Types</option>
                        {skuTypes.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest ml-1">Sku site:</label>
                      <select 
                        value={modalFilters.site}
                        onChange={e => setModalFilters(prev => ({...prev, site: e.target.value}))}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none transition-shadow shadow-sm"
                      >
                        <option value="all">All Sites</option>
                        {Array.from(siteMap.values()).flatMap(s => Array.from(s)).sort().map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest ml-1">Sku:</label>
                      <select 
                        value={modalFilters.part}
                        onChange={e => setModalFilters(prev => ({...prev, part: e.target.value}))}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none transition-shadow shadow-sm"
                      >
                        <option value="all">All SKUs</option>
                        {skus.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest ml-1">Week:</label>
                      <select 
                        value={modalFilters.week}
                        onChange={e => setModalFilters(prev => ({...prev, week: e.target.value}))}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none transition-shadow shadow-sm"
                      >
                        <option value="all">All Weeks</option>
                        {weekCols.map(w => <option key={w} value={w}>{w}</option>)}
                      </select>
                    </div>
                    
                    <div className="col-span-2 pt-2 mt-2 pb-1 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-[10px] font-black text-blue-700 uppercase tracking-[0.2em]">Risk & Metric Thresholds</span>
                      <ShieldAlert className="w-3.5 h-3.5 text-blue-600/40" />
                    </div>

                    <div className="col-span-2 grid grid-cols-2 gap-4">
                      {/* Visual Range Selector style */}
                      <div className="glass-inner-dark p-3 rounded-xl border border-slate-100 bg-slate-50/50">
                        <div className="flex items-center gap-2 mb-3">
                          <Package className="w-3.5 h-3.5 text-red-600" />
                          <span className="text-[10px] font-black text-slate-800 uppercase tracking-widest">Shortage Range</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400">MIN</span>
                            <input 
                              type="number"
                              value={modalFilters.shortageMin}
                              onChange={e => setModalFilters(prev => ({...prev, shortageMin: e.target.value}))}
                              className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-2 py-1.5 text-xs font-mono"
                              placeholder="0"
                            />
                          </div>
                          <div className="w-2 h-0.5 bg-slate-300" />
                          <div className="flex-1 relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400">MAX</span>
                            <input 
                              type="number"
                              value={modalFilters.shortageMax}
                              onChange={e => setModalFilters(prev => ({...prev, shortageMax: e.target.value}))}
                              className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-2 py-1.5 text-xs font-mono"
                              placeholder="∞"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="glass-inner-dark p-3 rounded-xl border border-slate-100 bg-slate-50/50">
                        <div className="flex items-center gap-2 mb-3">
                          <Zap className="w-3.5 h-3.5 text-orange-600" />
                          <span className="text-[10px] font-black text-slate-800 uppercase tracking-widest">Excess Range</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400">MIN</span>
                            <input 
                              type="number"
                              value={modalFilters.excessMin}
                              onChange={e => setModalFilters(prev => ({...prev, excessMin: e.target.value}))}
                              className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-2 py-1.5 text-xs font-mono"
                              placeholder="0"
                            />
                          </div>
                          <div className="w-2 h-0.5 bg-slate-300" />
                          <div className="flex-1 relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400">MAX</span>
                            <input 
                              type="number"
                              value={modalFilters.excessMax}
                              onChange={e => setModalFilters(prev => ({...prev, excessMax: e.target.value}))}
                              className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-2 py-1.5 text-xs font-mono"
                              placeholder="∞"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5 ml-1">
                        <Coins className="w-3.5 h-3.5 text-amber-600" />
                        OOS Value Min ($):
                      </label>
                      <input 
                        type="number"
                        value={modalFilters.oosValueMin}
                        onChange={e => setModalFilters(prev => ({...prev, oosValueMin: e.target.value}))}
                        placeholder="e.g. 500"
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5 ml-1">
                        <TrendingUp className="w-3.5 h-3.5 text-blue-700" />
                        MSTN Category:
                      </label>
                      <div className="flex p-1 bg-slate-100 rounded-xl">
                        {['all', 'high', 'low'].map(v => (
                          <button
                            key={v}
                            onClick={() => setModalFilters(prev => ({...prev, mstnFilter: v}))}
                            className={clsx(
                              'flex-1 py-1 text-[10px] font-black uppercase rounded-lg transition-all',
                              modalFilters.mstnFilter === v ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                            )}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 pt-6 border-t border-slate-100">
                    <button 
                      onClick={() => setModalView('preview')}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-8 rounded-lg shadow-lg shadow-blue-200 transition-all text-sm ml-auto"
                    >
                      OK
                    </button>
                    <button 
                      onClick={() => setIsDataModalOpen(false)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-6 rounded-lg transition-all text-sm"
                    >
                      Cancel
                    </button>
                    <button className="bg-white border border-slate-200 text-slate-400 font-medium py-2 px-4 rounded-lg text-xs cursor-not-allowed">
                      Help
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col h-full">
                  {/* Data Preview View */}
                  {(() => {
                    // FLATTEN LOGIC - Alert center view
                    const flattened = []
                    for (const b of blocks) {
                      // Initial Filtering based on hierarchy
                      if (modalFilters.region !== 'all' && b.region !== modalFilters.region) continue
                      if (modalFilters.location !== 'all' && b.location !== modalFilters.location) continue
                      if (modalFilters.skuType !== 'all' && b.skuType !== modalFilters.skuType) continue
                      if (modalFilters.site !== 'all' && b.site !== modalFilters.site) continue
                      if (modalFilters.part !== 'all' && b.sku !== modalFilters.part) continue

                      for (const week of weekCols) {
                        if (modalFilters.week !== 'all' && week !== modalFilters.week) continue

                        const rowData = { 
                          SKU: b.sku, 
                          Site: b.site, 
                          'Site Type': b.siteType, 
                          Week: week 
                        }
                        // Collect all figures into columns
                        for (const r of b.rows) {
                           rowData[r['Figure Name']] = r[week]
                        }

                        // Advanced Risk Filters
                        const shortage = Number(rowData['Shortage'] || 0)
                        if (modalFilters.shortageMin && shortage < Number(modalFilters.shortageMin)) continue
                        if (modalFilters.shortageMax && shortage > Number(modalFilters.shortageMax)) continue

                        const excess = Number(rowData['Excess'] || 0)
                        if (modalFilters.excessMin && excess < Number(modalFilters.excessMin)) continue
                        if (modalFilters.excessMax && excess > Number(modalFilters.excessMax)) continue

                        const oosVal = Number(rowData['Out of stock Value($)'] || 0)
                        if (modalFilters.oosValueMin && oosVal < Number(modalFilters.oosValueMin)) continue
                        
                        const excVal = Number(rowData['Excess and over($)'] || 0)
                        if (modalFilters.excessValueMin && excVal < Number(modalFilters.excessValueMin)) continue

                        const mstn = Number(rowData['MSTN%'] || 0)
                        if (modalFilters.mstnFilter === 'high' && mstn < 90) continue
                        if (modalFilters.mstnFilter === 'low' && mstn > 50) continue

                        flattened.push(rowData)
                      }
                    }

                    return (
                      <>
                        <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-100">
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => setModalView('settings')}
                              className="text-blue-600 hover:text-blue-700 font-bold text-xs flex items-center gap-1"
                            >
                              <ChevronRight className="w-3.5 h-3.5 rotate-180" />
                              Back to Settings
                            </button>
                            <h4 className="text-sm font-bold text-slate-800 ml-4">Preview: Column-Level Data ({flattened.length} rows)</h4>
                          </div>
                          <button 
                            onClick={() => handleDownloadCSV(flattened)}
                            className="flex items-center gap-1.5 bg-green-50 text-green-700 border border-green-200 px-3 py-1.5 rounded-lg hover:bg-green-100 transition-colors text-xs font-bold"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download Data
                          </button>
                        </div>

                        <div className="flex-1 overflow-auto rounded-xl border border-slate-100 bg-slate-50/50">
                          {flattened.length === 0 ? (
                            <div className="h-64 flex flex-col items-center justify-center text-slate-400 gap-2">
                              <Settings className="w-8 h-8 opacity-20" />
                              <span className="text-sm">No data matching these settings</span>
                            </div>
                          ) : (
                            <table className="w-full text-xs text-left border-collapse">
                              <thead className="sticky top-0 bg-white border-b border-slate-200">
                                <tr>
                                  <th className="px-3 py-3 font-bold text-slate-700">SKU</th>
                                  <th className="px-3 py-3 font-bold text-slate-700">Site</th>
                                  <th className="px-3 py-3 font-bold text-slate-700">Week</th>
                                  <th className="px-3 py-3 font-bold text-slate-700 text-right">Shortage</th>
                                  <th className="px-3 py-3 font-bold text-slate-700 text-right">Excess</th>
                                  <th className="px-3 py-3 font-bold text-slate-700 text-right">MSTN%</th>
                                  <th className="px-3 py-3 font-bold text-slate-700 text-right">OOS Value</th>
                                </tr>
                              </thead>
                              <tbody>
                                {flattened.slice(0, 50).map((r, i) => (
                                  <tr key={i} className="border-b border-slate-50 hover:bg-white transition-colors">
                                    <td className="px-3 py-2 text-slate-600 font-medium">{r.SKU}</td>
                                    <td className="px-3 py-2 text-slate-500">{r.Site}</td>
                                    <td className="px-3 py-2 text-slate-500 font-mono text-[10px]">{r.Week}</td>
                                    <td className={clsx("px-3 py-2 text-right font-mono", r['Shortage'] > 0 ? "text-red-500 font-bold" : "text-slate-400")}>{r['Shortage'] || '—'}</td>
                                    <td className={clsx("px-3 py-2 text-right font-mono", r['Excess'] > 0 ? "text-orange-500 font-bold" : "text-slate-400")}>{r['Excess'] || '—'}</td>
                                    <td className={clsx("px-3 py-2 text-right font-mono", r['MSTN%'] < 50 ? "text-red-500" : "text-slate-500")}>{r['MSTN%']}%</td>
                                    <td className={clsx("px-3 py-2 text-right font-mono text-slate-700", r['Out of stock Value($)'] > 0 && "font-bold")}>{formatVal(r['Out of stock Value($)'], 'Value')}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </div>
                        <div className="mt-4 text-[10px] text-slate-400 italic text-center">
                          {flattened.length > 50 ? "Note: Showing first 50 rows. Download for full dataset." : "Preview of filtered data."}
                        </div>
                      </>
                    )
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
