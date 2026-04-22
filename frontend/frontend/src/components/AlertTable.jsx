import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { 
  Search, ShieldAlert, Zap, Radio, Send, X, CheckCircle, 
  ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Columns, Filter, Info, Download, FileSpreadsheet 
} from 'lucide-react'
import clsx from 'clsx'
import Papa from 'papaparse'
import { useAlertContext } from '../context/AlertContext'
import AlertRowDetail from './AlertRowDetail'
import AlertPreviewModal from './AlertPreviewModal'

// ── Constants ─────────────────────────────────────────────────────────────────
const PRI = {
  P1: { badge: 'badge-p1', label: 'Critical',  dot: 'bg-rose-500' },
  P2: { badge: 'badge-p2', label: 'At-Risk',   dot: 'bg-amber-500' },
  P3: { badge: 'badge-p3', label: 'Potential', dot: 'bg-sky-400' },
}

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

const SCORE_BG = {
  P1: 'linear-gradient(90deg, #F43F5E, #9F1239)',
  P2: 'linear-gradient(90deg, #F59E0B, #B45309)',
  P3: 'linear-gradient(90deg, #38BDF8, #0369A1)',
}

const ALERT_TYPE_STYLE = {
  'Critical MSTN': { bg: 'bg-red-100',       text: 'text-red-500',     border: 'border-red-200' },
  'High MSTN':     { bg: 'bg-orange-500/[0.12]',   text: 'text-orange-500', border: 'border-orange-500/25' },
  'High ESTN':     { bg: 'bg-orange-100',       text: 'text-orange-500',    border: 'border-orange-200' },
  'Medium MSTN':   { bg: 'bg-blue-100',         text: 'text-blue-600',      border: 'border-blue-200' },
  'Low MSTN':      { bg: 'bg-green-100',         text: 'text-green-600',      border: 'border-green-200' },
  'Low ESTN':      { bg: 'bg-green-50',         text: 'text-green-600/80',   border: 'border-green-100' },
}

const ALL_COLS = [
  { key: 'Priority',       label: 'Priority',   filterable: true, narrow: true  },
  { key: 'Priority_Score', label: 'Score',       mono: true, narrow: true        },
  { key: 'Alert_ID',       label: 'Alert ID',    mono: true, narrow: true        },
  { key: 'SKU',            label: 'SKU',         bold: true, filterable: true },
  { key: 'Site',           label: 'Site',        filterable: true  },
  { key: 'Site Type',      label: 'Site Type',   filterable: true  },
  { key: 'Week_Index',     label: 'Week',        mono: true, filterable: true, narrow: true },
  { key: 'Alert',          label: 'Alert',       filterable: true  },
  { key: 'Alert Type',     label: 'Type',        filterable: true  },
  { key: 'Shortage',       label: 'Shortage',    mono: true, center: true        },
  { key: 'Excess',         label: 'Excess',      mono: true, center: true        },
  { key: 'MSTN%',          label: 'MSTN%',       mono: true, center: true        },
  { key: 'ESTN%',          label: 'ESTN%',       mono: true, center: true        },
  { key: 'Out of stock Value($)', label: 'OOS<br/>Value ($)',    mono: true, wide: true, center: true },
  { key: 'Excess and over($)',   label: 'Excess<br/>Val ($)',   mono: true, wide: true, center: true },
  { key: 'Agentic_RCA',          label: 'RCA',                  ultraWide: true, filterable: false },
  { key: '_trend',         label: 'Trend',       mono: true, computed: true },
]

const DEFAULT_VISIBLE = new Set([
  'Priority', 'Priority_Score', 'Alert_ID', 'SKU', 'Site', 'Site Type',
  'Week_Index', 'Alert', 'Alert Type', 'Shortage', 'Excess', 'Out of stock Value($)', 'Excess and over($)', 'Agentic_RCA'
])

const PAGE_SIZES = [25, 50, 100]

function getStatisticalStats(values) {
  if (!values || values.length === 0) return { mean: 0, stdDev: 0 };
  const nums = values.map(v => Number(v)).filter(n => !isNaN(n));
  if (nums.length === 0) return { mean: 0, stdDev: 0 };

  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  const variance = nums.reduce((sq, n) => sq + Math.pow(n - mean, 2), 0) / nums.length;
  const stdDev = Math.sqrt(variance);
  return { mean, stdDev };
}

// ── Column Filter Dropdown ────────────────────────────────────────────────────
function ColumnFilterDropdown({ colKey, rows, colFilters, setColFilters, anchorRect, onClose }) {
  const [search, setSearch] = useState('')
  const ref = useRef(null)

  const allValues = useMemo(() => {
    const s = new Set()
    for (const r of rows) {
      const v = r[colKey]
      s.add(v == null || v === '' ? '(Blank)' : String(v))
    }
    return [...s].sort((a, b) => {
      if (a === '(Blank)') return 1
      if (b === '(Blank)') return -1
      const na = Number(a), nb = Number(b)
      if (!isNaN(na) && !isNaN(nb)) return na - nb
      return a.localeCompare(b)
    })
  }, [rows, colKey])

  const current      = colFilters[colKey]
  const isAllSelected = !current
  const display      = search ? allValues.filter(v => v.toLowerCase().includes(search.toLowerCase())) : allValues
  const isChecked    = (v) => isAllSelected || current.has(v)

  const toggleValue = (val) => {
    setColFilters(prev => {
      const next = { ...prev }
      if (!next[colKey]) {
        const s = new Set(allValues)
        s.delete(val)
        next[colKey] = s
      } else {
        const s = new Set(next[colKey])
        s.has(val) ? s.delete(val) : s.add(val)
        if (s.size === allValues.length) delete next[colKey]
        else next[colKey] = s
      }
      return next
    })
  }

  const selectAll = () => setColFilters(p => { const n = { ...p }; delete n[colKey]; return n })
  const clearAll  = () => setColFilters(p => ({ ...p, [colKey]: new Set() }))

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [onClose])

  const top  = anchorRect ? anchorRect.bottom + 4 : 0
  const left = anchorRect ? Math.min(anchorRect.left, window.innerWidth - 240) : 0

  return (
    <div
      ref={ref}
      style={{ position: 'fixed', top, left, zIndex: 300 }}
      className="w-56 max-h-72 bg-white border border-slate-100 rounded-[1.25rem] shadow-[0_20px_50px_rgba(0,0,0,0.2)] flex flex-col overflow-hidden animate-slide-up"
      onClick={e => e.stopPropagation()}
    >
      <div className="p-3 border-b border-slate-100 bg-slate-50/50">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
          <input
            autoFocus
            placeholder="Search..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-[10px] bg-white border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:border-amber-400 transition-all font-bold"
          />
        </div>
      </div>
      <div className="flex gap-2 p-2 border-b border-slate-100 bg-white">
        <button onClick={selectAll} className="flex-1 py-1.5 text-[9px] font-black uppercase tracking-widest text-[#0F172A] bg-slate-100 rounded-lg hover:bg-amber-400 transition-all">
          All
        </button>
        <button onClick={clearAll} className="flex-1 py-1.5 text-[9px] font-black uppercase tracking-widest text-rose-500 bg-rose-50 rounded-lg hover:bg-rose-100 transition-all">
          None
        </button>
      </div>
      <div className="flex-1 overflow-y-auto py-2 custom-scrollbar">
        {display.length === 0
          ? <div className="px-4 py-8 text-center text-[10px] text-slate-400 font-bold uppercase tracking-widest">No results</div>
          : display.map(val => (
            <label key={val} className="flex items-center gap-3 px-4 py-2 cursor-pointer hover:bg-slate-50 transition-colors group">
              <input
                type="checkbox"
                checked={isChecked(val)}
                onChange={() => toggleValue(val)}
                className="w-3.5 h-3.5 rounded border-slate-300 bg-white cursor-pointer"
                style={{ accentColor: '#FFB800' }}
              />
              <span className="text-[11px] font-bold text-slate-600 group-hover:text-[#0F172A] transition-colors">{val}</span>
            </label>
          ))
        }
      </div>
      <div className="flex items-center justify-between p-3 border-t border-slate-100 bg-slate-50/50">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">
          {current ? `${current.size}/${allValues.length}` : `All active`}
        </span>
        <button onClick={onClose} className="px-5 py-1.5 text-[10px] font-black uppercase tracking-widest bg-[#0F172A] text-white rounded-lg hover:bg-amber-400 hover:text-[#0F172A] transition-all shadow-sm">
          Done
        </button>
      </div>
    </div>
  )
}

// ── Column Visibility Toggle ──────────────────────────────────────────────────
function ColumnToggleDropdown({ visibleCols, setVisibleCols, onClose }) {
  const ref = useRef(null)

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [onClose])

  const toggle = (key) => {
    setVisibleCols(prev => {
      const next = new Set(prev)
      if (next.has(key)) { if (next.size <= 3) return prev; next.delete(key) }
      else next.add(key)
      return next
    })
  }

  const showAll    = () => setVisibleCols(new Set(ALL_COLS.map(c => c.key)))
  const hiddenCount = ALL_COLS.length - visibleCols.size

  return (
    <div
      ref={ref}
      className="absolute top-10 right-0 z-50 w-52 max-h-80 bg-white border border-slate-100 rounded-[1.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.2)] flex flex-col overflow-hidden animate-slide-up"
      onClick={e => e.stopPropagation()}
    >
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50/50">
        <span className="text-[9px] font-black uppercase tracking-[0.15em] text-slate-400">Layout</span>
        {hiddenCount > 0 && (
          <button onClick={showAll} className="text-[9px] font-black uppercase tracking-widest text-amber-500 hover:text-amber-600 transition-colors">
            Reset
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto py-2 custom-scrollbar">
        {ALL_COLS.map(col => (
          <label key={col.key} className="flex items-center gap-3 px-5 py-2 cursor-pointer hover:bg-slate-50 transition-colors group">
            <input
              type="checkbox"
              checked={visibleCols.has(col.key)}
              onChange={() => toggle(col.key)}
              className="w-3.5 h-3.5 rounded border-slate-300 bg-white cursor-pointer"
              style={{ accentColor: '#FFB800' }}
            />
            <span className="text-[11px] font-bold text-slate-600 group-hover:text-[#0F172A] transition-colors">{col.label}</span>
          </label>
        ))}
      </div>
      <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50/50">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{visibleCols.size}/{ALL_COLS.length} Active</span>
        <button onClick={onClose} className="px-5 py-1.5 text-[10px] font-black uppercase tracking-widest bg-[#0F172A] text-white rounded-lg hover:bg-amber-400 hover:text-[#0F172A] transition-all shadow-sm">
          Done
        </button>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function AlertTable({ data, userRole }) {
  // Top-level filters
  const [priFilter,       setPriFilter]       = useState('all')
  const [skuFilter,       setSkuFilter]       = useState('all')
  const [siteFilter,      setSiteFilter]      = useState('all')
  const [siteTypeFilter,  setSiteTypeFilter]  = useState('all')
  const [alertTypeFilter, setAlertTypeFilter] = useState('all')
  const [weekFilter,      setWeekFilter]      = useState('all')
  const [search,          setSearch]          = useState('')

  // Sort
  const [sortField, setSortField] = useState('Priority_Score')
  const [sortDir,   setSortDir]   = useState('desc')

  // Pagination
  const [page,     setPage]     = useState(1)
  const [pageSize, setPageSize] = useState(50)

  // Column filters
  const [colFilters,    setColFilters]    = useState({})
  const [openColFilter, setOpenColFilter] = useState(null)
  const [filterAnchor,  setFilterAnchor]  = useState(null)

  // Column visibility
  const [visibleCols,   setVisibleCols]   = useState(DEFAULT_VISIBLE)
  const [showColToggle, setShowColToggle] = useState(false)

  // Row detail drawer
  const [selectedRow, setSelectedRow] = useState(null)

  // Send comm (via context)
  const [selected,     setSelected]     = useState(new Set())
  const [showToast,    setShowToast]    = useState(false)
  const [toastMsg,     setToastMsg]     = useState('')
  const [showPreview,  setShowPreview]  = useState(false)
  const { sendMode, setSendMode, dispatchedIds, dispatch } = useAlertContext()

  // ── Base alerts ─────────────────────────────────────────────────────────────
  const alerts = useMemo(() => {
    if (!data?.length) return []
    return data.filter(r => r.Priority && r.Priority !== 'None' && r.Alert_ID)
  }, [data])

  // ── WoW MSTN% trend (computed from ALL data rows) ───────────────────────────
  const trendLookup = useMemo(() => {
    if (!data?.length) return {}
    const groups = {}
    for (const r of data) {
      const k = `${r.SKU}|${r.Site}`
      if (!groups[k]) groups[k] = []
      groups[k].push(r)
    }
    for (const arr of Object.values(groups)) arr.sort((a, b) => a.Week_Index - b.Week_Index)
    const lookup = {}
    for (const arr of Object.values(groups)) {
      arr.forEach((r, i) => {
        const mstn = r['MSTN%'], prev = i > 0 ? arr[i - 1]['MSTN%'] : null
        lookup[`${r.SKU}|${r.Site}|${r.Week_Index}`] =
          (mstn != null && prev != null) ? Math.round((mstn - prev) * 10) / 10 : null
      })
    }
    return lookup
  }, [data])

  const thresholdsMap = useMemo(() => {
    if (!data?.length) return {}
    const groups = {}
    for (const r of data) {
      if (!r.SKU || !r.Site) continue
      const k = `${r.SKU}|${r.Site}`
      if (!groups[k]) groups[k] = { shortage: [], excess: [], oos: [], env: [] }
      groups[k].shortage.push(r.Shortage)
      groups[k].excess.push(r.Excess)
      groups[k].oos.push(r['Out of stock Value($)'])
      groups[k].env.push(r['Excess and over($)'])
    }
    const lookup = {}
    for (const [k, obj] of Object.entries(groups)) {
      lookup[k] = {
        'Shortage': getStatisticalStats(obj.shortage),
        'Excess': getStatisticalStats(obj.excess),
        'Out of stock Value($)': getStatisticalStats(obj.oos),
        'Excess and over($)': getStatisticalStats(obj.env)
      }
    }
    return lookup
  }, [data])

  const enrichedAlerts = useMemo(() =>
    alerts.map(r => ({
      ...r,
      _trendDelta: trendLookup[`${r.SKU}|${r.Site}|${r.Week_Index}`] ?? null,
    }))
  , [alerts, trendLookup])

  // ── Filter option lists ──────────────────────────────────────────────────────
  const { skus, sites, weeks, alertTypes } = useMemo(() => ({
    skus:       [...new Set(alerts.map(a => a.SKU))].sort(),
    sites:      [...new Set(alerts.map(a => a.Site))].sort(),
    weeks:      [...new Set(alerts.map(a => a.Week_Index))].sort((a, b) => a - b),
    alertTypes: [...new Set(alerts.map(a => a['Alert Type']).filter(Boolean))].sort(),
  }), [alerts])

  const availableSites = useMemo(() => {
    if (siteTypeFilter === 'all') return sites
    return [...new Set(alerts.filter(a => a['Site Type'] === siteTypeFilter).map(a => a.Site))].sort()
  }, [alerts, sites, siteTypeFilter])

  // ── Top-level filter ─────────────────────────────────────────────────────────
  const topFiltered = useMemo(() =>
    enrichedAlerts.filter(a => {
      if (priFilter       !== 'all' && a.Priority        !== priFilter)       return false
      if (skuFilter       !== 'all' && a.SKU             !== skuFilter)       return false
      if (siteFilter      !== 'all' && a.Site            !== siteFilter)      return false
      if (siteTypeFilter  !== 'all' && a['Site Type']    !== siteTypeFilter)   return false
      if (alertTypeFilter !== 'all' && a['Alert Type']   !== alertTypeFilter) return false
      if (weekFilter      !== 'all' && String(a.Week_Index) !== weekFilter)   return false
      if (search) {
        const s = search.toLowerCase()
        if (!(a.Alert_ID?.toLowerCase().includes(s) || a.SKU?.toLowerCase().includes(s) ||
              a.Site?.toLowerCase().includes(s)      || a.Alert?.toLowerCase().includes(s)))
          return false
      }
      return true
    })
  , [enrichedAlerts, priFilter, skuFilter, siteFilter, alertTypeFilter, weekFilter, search])

  // ── Column filter ────────────────────────────────────────────────────────────
  const colFiltered = useMemo(() => {
    const keys = Object.keys(colFilters)
    if (!keys.length) return topFiltered
    return topFiltered.filter(row => {
      for (const key of keys) {
        const allowed = colFilters[key]
        if (!allowed.size) return false
        const v = row[key]
        if (!allowed.has(v == null || v === '' ? '(Blank)' : String(v))) return false
      }
      return true
    })
  }, [topFiltered, colFilters])

  // ── Sort ─────────────────────────────────────────────────────────────────────
  const sorted = useMemo(() =>
    [...colFiltered].sort((a, b) => {
      const av = a[sortField] ?? 0, bv = b[sortField] ?? 0
      if (typeof av === 'number' && typeof bv === 'number')
        return sortDir === 'desc' ? bv - av : av - bv
      return sortDir === 'desc'
        ? String(bv).localeCompare(String(av))
        : String(av).localeCompare(String(bv))
    })
  , [colFiltered, sortField, sortDir])

  // ── Pagination ───────────────────────────────────────────────────────────────
  const totalRows  = sorted.length
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize))
  const safePage   = Math.min(page, totalPages)
  const paged      = sorted.slice((safePage - 1) * pageSize, safePage * pageSize)

  // ── Counts for quick stats ───────────────────────────────────────────────────
  const priCounts = useMemo(() => {
    const c = { P1: 0, P2: 0, P3: 0 }
    const filteredIgnoringPri = enrichedAlerts.filter(a => {
      if (skuFilter       !== 'all' && a.SKU             !== skuFilter)       return false
      if (siteFilter      !== 'all' && a.Site            !== siteFilter)      return false
      if (siteTypeFilter  !== 'all' && a['Site Type']    !== siteTypeFilter)   return false
      if (alertTypeFilter !== 'all' && a['Alert Type']   !== alertTypeFilter) return false
      if (weekFilter      !== 'all' && String(a.Week_Index) !== weekFilter)   return false
      if (search) {
        const s = search.toLowerCase()
        if (!(a.Alert_ID?.toLowerCase().includes(s) || a.SKU?.toLowerCase().includes(s) ||
              a.Site?.toLowerCase().includes(s)      || a.Alert?.toLowerCase().includes(s)))
          return false
      }
      return true
    })
    for (const a of filteredIgnoringPri) if (c[a.Priority] !== undefined) c[a.Priority]++
    return c
  }, [enrichedAlerts, skuFilter, siteFilter, siteTypeFilter, alertTypeFilter, weekFilter, search])

  const activeCols          = useMemo(() => ALL_COLS.filter(c => visibleCols.has(c.key)), [visibleCols])
  const activeColFilterCount = Object.keys(colFilters).length

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const handleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'desc' ? 'asc' : 'desc')
    else { setSortField(field); setSortDir('desc') }
    setPage(1)
  }

  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleSend = async () => {
    if (sendMode === 'manual') {
      if (!selected.size) return
      setShowPreview(true)
    } else {
      // Automatic mode: send P1 and P2 alerts
      const autoIds = enrichedAlerts
        .filter(a => (a.Priority === 'P1' || a.Priority === 'P2') && !dispatchedIds.has(a.Alert_ID))
        .map(a => a.Alert_ID)
        .slice(0, 5)
      
      if (autoIds.length > 0) {
        setToastMsg('Dispatching P1 + P2 alerts...')
        setShowToast(true)
        const success = await dispatch(autoIds)
        if (success) {
          setToastMsg(`Dispatched ${autoIds.length} P1 + P2 alert${autoIds.length !== 1 ? 's' : ''} successfully`)
        } else {
          setToastMsg('Failed to dispatch alerts. Check console for details.')
        }
      } else {
        setToastMsg('No new P1 or P2 alerts to dispatch')
        setShowToast(true)
      }
      setTimeout(() => setShowToast(false), 3500)
    }
  }

  const handlePreviewConfirm = async () => {
    const ids = [...selected]
    setToastMsg(`Sending ${ids.length} alert${ids.length !== 1 ? 's' : ''}...`)
    setShowToast(true)
    
    const success = await dispatch(ids)
    if (success) {
      setToastMsg(`Dispatched ${ids.length} alert${ids.length !== 1 ? 's' : ''} via Power Automate`)
      setSelected(new Set())
      setShowPreview(false)
    } else {
      setToastMsg('Failed to dispatch. Check console for details.')
    }
    setTimeout(() => setShowToast(false), 3500)
  }

  const handlePreviewDiscard = () => {
    setShowPreview(false)
  }

  const handleColFilterClick = useCallback((colKey, e) => {
    e.stopPropagation()
    if (openColFilter === colKey) { setOpenColFilter(null); return }
    setFilterAnchor(e.currentTarget.getBoundingClientRect())
    setOpenColFilter(colKey)
  }, [openColFilter])

  const clearAllColFilters = () => { setColFilters({}); setPage(1) }

  const resetTopFilters = () => {
    setPriFilter('all'); setSkuFilter('all'); setSiteFilter('all')
    setSiteTypeFilter('all'); setAlertTypeFilter('all'); setWeekFilter('all'); setSearch('')
  }

  const handleDownloadCSV = async (rows, filename = 'alert_center_data') => {
    if (!rows || rows.length === 0) return
    const csv = Papa.unparse(rows)
    const csvData = "\ufeff" + csv
    const datedFilename = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`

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

    try {
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement("a")
      const url = URL.createObjectURL(blob)
      link.setAttribute("href", url)
      link.setAttribute("download", datedFilename)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (err) {
      console.error('Download failed', err)
    }
  }

  const activeTopFilterCount = [
    priFilter !== 'all', skuFilter !== 'all', siteFilter !== 'all',
    siteTypeFilter !== 'all', alertTypeFilter !== 'all', weekFilter !== 'all', !!search,
  ].filter(Boolean).length

  // ── Cell renderer ────────────────────────────────────────────────────────────
  const renderCell = (col, row) => {
    const val = row[col.key]
    switch (col.key) {
      case 'Priority':
        return (
          <span className={clsx(
            'px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest border shadow-sm inline-block min-w-16 text-center',
            row.Priority === 'P1' ? 'bg-rose-50 border-rose-100 text-rose-600' :
            row.Priority === 'P2' ? 'bg-amber-50 border-amber-100 text-amber-600' :
            'bg-sky-50 border-sky-100 text-sky-600'
          )}>
            {PRI[row.Priority]?.label || row.Priority}
          </span>
        )

      case 'Priority_Score':
        return (
          <div className="flex items-center gap-3">
             <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden shadow-inner flex-shrink-0">
               <div 
                 className="h-full rounded-full transition-all duration-1000" 
                 style={{ width: `${Math.min(100, val || 0)}%`, background: SCORE_BG[row.Priority] || '#94A3B8' }} 
               />
             </div>
             <span className="font-black text-[11px] text-[#0F172A] tabular-nums">{val}</span>
          </div>
        )

      case 'Alert_ID':
        return <span className="font-bold text-[10px] text-slate-400 uppercase tracking-tight">{val}</span>

      case 'Week_Index':
        return <span className="font-black text-[#0F172A] text-[11px]">W{val}</span>

      case 'Alert Type': {
        const ts = ALERT_TYPE_STYLE[val]
        return ts
          ? <span className={clsx('text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border shadow-sm', ts.bg, ts.text, ts.border)}>{val}</span>
          : <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-50 text-slate-500 border border-slate-200">{val}</span>
      }

      case 'Shortage':
      case 'Excess':
      case 'Out of stock Value($)':
      case 'Excess and over($)': {
        const stats = thresholdsMap[`${row.SKU}|${row.Site}`]?.[col.key]
        const n = Number(val || 0)
        if (n === 0) return <span className="text-slate-200">—</span>

        let colorClass = (col.key === 'Excess' ? 'text-amber-500' : (col.key === 'Excess and over($)' ? 'text-amber-600' : 'text-rose-500'))
        
        if (stats) {
          const { mean, stdDev } = stats
          if (stdDev > 0) {
            const zScore = (n - mean) / stdDev
            if (zScore > 3) colorClass = 'text-rose-600 font-black'
            else if (zScore > 1.5) colorClass = 'text-amber-600 font-black'
            else colorClass = 'text-slate-700 font-black'
          } else if (n > mean) colorClass = 'text-rose-600 font-black'
          else colorClass = 'text-slate-700 font-black'
        }

        const isMoney = col.key.includes('$')
        return (
          <span className={clsx('font-black text-[11px] tabular-nums', colorClass)}>
            {isMoney ? formatVal(n, 'Value') : n.toLocaleString()}
          </span>
        )
      }

      case 'MSTN%': {
        const p = Number(val)
        const c = p < 50 ? 'text-rose-500' : p < 90 ? 'text-amber-500' : 'text-emerald-600'
        return <span className={clsx('font-black text-[11px] tabular-nums', c)}>{val}%</span>
      }

      case 'ESTN%': {
        const p = Number(val)
        const c = p > 20 ? 'text-rose-500' : p > 0 ? 'text-amber-500' : 'text-slate-400'
        return <span className={clsx('font-black text-[11px] tabular-nums', c)}>{val}%</span>
      }

      case '_trend': {
        const delta = row._trendDelta
        if (delta == null) return <span className="text-slate-300">—</span>
        const c = delta > 5 ? 'text-emerald-600' : delta > 0 ? 'text-emerald-500/70' : delta === 0 ? 'text-slate-400' : delta > -5 ? 'text-amber-500' : 'text-rose-500'
        const arrow = delta > 5 ? '▲' : delta > 0 ? '↗' : delta === 0 ? '→' : delta > -5 ? '↘' : '▼'
        const str   = delta > 0 ? `+${delta}` : `${delta}`
        return <span className={clsx('font-black text-[10px] tabular-nums px-1.5 py-0.5 rounded-lg bg-slate-50 border border-slate-100 shadow-sm', c)}>{arrow} {str}pp</span>
      }

      default:
        return val ? <span className="text-[#0F172A] font-black">{val}</span> : <span className="text-slate-300">—</span>
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="h-[calc(100vh-110px)] flex flex-col p-4 bg-white overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-rose-500 flex items-center justify-center shadow-sm border border-blue-100">
             <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-[#0F172A] tracking-tight">Alert Center</h2>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
               {colFiltered.length} of {alerts.length} alerts · Triage, analyze, and dispatch
            </p>
          </div>
        </div>

        {/* Priority Quick Stats */}
        <div className="flex items-center gap-2">
          {Object.entries(PRI).map(([key, { label, dot }]) => (
            <button
              key={key}
              onClick={() => setPriFilter(priFilter === key ? 'all' : key)}
              className={clsx(
                'px-3 py-1.5 rounded-lg flex items-center justify-between min-w-[130px] cursor-pointer transition-all duration-300 border shadow-sm group',
                priFilter === key 
                  ? 'bg-amber-100 border-slate-900 ring-2 ring-slate-100' 
                  : 'bg-amber-50 border-amber-200 hover:border-amber-400 hover:shadow-md'
              )}
            >
              <div className="flex items-center gap-2.5">
                <div className={clsx('w-2 h-2 rounded-full flex-shrink-0', dot)} />
                <div className="flex flex-col leading-none">
                  <span className="text-[9px] font-black text-black uppercase tracking-tighter mb-0.5">{key}</span>
                  <span className="text-[11px] font-black text-[#0F172A] tracking-tight">{label}</span>
                </div>
              </div>
              <span className="text-[14px] font-black text-[#0F172A] ml-2 tabular-nums">{priCounts[key]}</span>
            </button>
          ))}
          {priFilter !== 'all' && (
            <button 
              onClick={() => setPriFilter('all')} 
              className="flex items-center justify-center w-8 h-8 rounded-xl text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 transition-all"
              title="Clear Filter"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {userRole !== 'receiver' && (
        <div className="bg-amber-50/50 rounded-[2rem] p-3 mb-1 border border-amber-400 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-5 opacity-5 group-hover:opacity-10 transition-opacity">
             <Send className="w-20 h-20 text-[#0F172A] rotate-12" />
          </div>
          
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-lg">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[13px] font-black text-[#0F172A] tracking-tight">Communication Dispatch</h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Power Automate Cloud Integration Service</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center p-1 bg-white rounded-xl border border-slate-200 shadow-sm">
                <button
                  onClick={() => setSendMode('auto')}
                  className={clsx(
                    'flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all',
                    sendMode === 'auto' ? 'bg-amber-400 text-[#0F172A] shadow-sm' : 'text-slate-400 hover:text-[#0F172A]'
                  )}
                >
                  <Zap className="w-3 h-3" />
                  Automatic
                </button>
                <button
                  onClick={() => { setSendMode('manual'); setSelected(new Set()); }}
                  className={clsx(
                    'flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all',
                    sendMode === 'manual' ? 'bg-amber-400 text-[#0F172A] shadow-sm' : 'text-slate-400 hover:text-[#0F172A]'
                  )}
                >
                  <Radio className="w-3 h-3" />
                  Manual
                </button>
              </div>
              <button 
                onClick={handleSend} 
                disabled={sendMode === 'manual' && !selected.size}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-emerald-600 text-white hover:bg-emerald-700 transition-all shadow-lg disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Send className="w-3.5 h-3.5" />
                {sendMode === 'auto' ? 'Dispatch All P1+P2' : `Send (${selected.size}) Alerts`}
              </button>
            </div>
          </div>
          {sendMode === 'manual' && selected.size > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-200 flex items-center gap-3 text-[10px] text-amber-600 font-black uppercase tracking-widest">
              <Radio className="w-3 h-3 animate-pulse" />
              {selected.size} Active Selection{selected.size !== 1 ? 's' : ''} ready
              <button onClick={() => setSelected(new Set())} className="ml-auto text-slate-400 hover:text-[#0F172A] underline transition-colors">
                Discard Selection
              </button>
            </div>
          )}
        </div>
      )}


      {/* Filter Bar */}
      <div className="flex items-center gap-2 mb-1 p-1 bg-slate-50/50 rounded-2xl border border-slate-100">
        <div className="relative flex-1 max-w-sm group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-amber-500 transition-colors" />
          <input
            type="text"
            placeholder="Search Alert ID, SKU, Site..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="w-full pl-12 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 focus:outline-none focus:border-amber-400 focus:ring-4 focus:ring-amber-50 transition-all placeholder:text-slate-400"
          />
        </div>
        
        <div className="flex items-center gap-2">
           {[
             { value: priFilter,       setter: setPriFilter,       options: [{v: 'all', l: 'All Priorities'}, ...Object.entries(PRI).map(([k, v]) => ({v: k, l: k}))] },
             { value: alertTypeFilter, setter: setAlertTypeFilter, options: [{v: 'all', l: 'All Types'}, ...alertTypes.map(t => ({v: t, l: t}))] },
             { value: siteTypeFilter,  setter: (v) => { setSiteTypeFilter(v); setSiteFilter('all'); }, options: [{v: 'all', l: 'All Types'}, {v: 'Factory', l: 'Factory'}, {v: 'DC', l: 'DC'}] },
             { value: siteFilter,      setter: setSiteFilter,      options: [{v: 'all', l: `All Sites (${availableSites.length})`}, ...availableSites.map(s => ({v: s, l: s}))] },
             { value: skuFilter,       setter: setSkuFilter,       options: [{v: 'all', l: 'All SKUs'}, ...skus.map(s => ({v: s, l: s}))] },
             { value: weekFilter,      setter: setWeekFilter,      options: [{v: 'all', l: 'All Weeks'}, ...weeks.map(w => ({v: String(w), l: `Week ${w}`}))] }
           ].map((f, idx) => (
             <div className="relative" key={idx}>
               <select 
                 value={f.value} 
                 onChange={e => { f.setter(e.target.value); setPage(1); }}
                 className="pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-[11px] font-black text-slate-700 focus:outline-none focus:border-amber-400 transition-all appearance-none cursor-pointer min-w-[130px]"
               >
                 {f.options.map(opt => <option key={opt.v} value={opt.v}>{opt.l}</option>)}
               </select>
               <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
             </div>
           ))}
        </div>

        {(activeTopFilterCount > 0 || activeColFilterCount > 0) && (
          <button
            onClick={() => { resetTopFilters(); clearAllColFilters(); setPage(1); }}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[10px] font-black text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 transition-all ml-1"
          >
            <X className="w-3.5 h-3.5" /> RESET
          </button>
        )}
      </div>

      {/* Pagination + Controls Bar */}
      <div className="flex items-center justify-between mb-1 text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">
        <span>
          {totalRows === 0
            ? 'No alerts matching criteria'
            : `${((safePage - 1) * pageSize) + 1}-${Math.min(safePage * pageSize, totalRows)} of ${totalRows.toLocaleString()} Active Alerts`}
        </span>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span>Show</span>
            {PAGE_SIZES.map(size => (
              <button
                key={size}
                onClick={() => { setPageSize(size); setPage(1) }}
                className={clsx(
                  'px-3 py-1 rounded-lg border transition-all cursor-pointer',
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
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:border-amber-400 disabled:opacity-30 disabled:hover:border-slate-200 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-slate-900 mx-1">{safePage} <span className="text-slate-300">/</span> {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:border-amber-400 disabled:opacity-30 disabled:hover:border-slate-200 transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            
            {/* Column visibility toggle */}
            <div className="relative ml-2">
              <button
                onClick={() => setShowColToggle(v => !v)}
                className={clsx(
                  'p-1.5 rounded-lg border transition-all cursor-pointer',
                  showColToggle ? 'bg-amber-400 border-amber-500 text-white' : 'border-slate-200 text-slate-500 hover:border-amber-400'
                )}
                title="Table Columns"
              >
                <Columns className="w-4 h-4" />
              </button>
              {showColToggle && (
                <ColumnToggleDropdown
                  visibleCols={visibleCols}
                  setVisibleCols={setVisibleCols}
                  onClose={() => setShowColToggle(false)}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="flex-1 min-h-0 overflow-hidden rounded-[2rem] border border-slate-100 bg-white shadow-sm flex flex-col mt-1">
        <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
          <table className="w-full text-[11px] border-collapse">
            <thead className="sticky top-0 z-20">
              <tr className="bg-[#0F172A] border-b border-white/10">
                {sendMode === 'manual' && (
                  <th className="px-5 py-3 border-b border-white/10 text-left">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selected.size === paged.length && paged.length > 0}
                        onChange={() => {
                          if (selected.size === paged.length) setSelected(new Set())
                          else setSelected(new Set(paged.map(a => a.Alert_ID)))
                        }}
                        className="w-4 h-4 rounded border-white/20 bg-white/5 cursor-pointer ring-offset-[#0F172A] focus:ring-amber-400"
                        style={{ accentColor: '#FFB800' }}
                      />
                    </div>
                  </th>
                )}
                {activeCols.map(col => {
                  const isSorted   = sortField === col.key
                  const hasFilter  = !!colFilters[col.key]
                  return (
                    <th key={col.key} className={clsx(
                      'px-3.5 py-3 text-left select-none border-b border-white/10 transition-all',
                      col.narrow && 'w-16 whitespace-nowrap',
                      col.wide && 'min-w-[130px] whitespace-nowrap',
                      col.ultraWide && 'min-w-[280px] max-w-[380px] whitespace-normal'
                    )}>
                      <div className={clsx('flex items-center gap-2', col.center && 'justify-center')}>
                          <span
                            onClick={() => handleSort(col.key)}
                            className={clsx(
                              'text-[10px] font-black uppercase tracking-[0.15em] cursor-pointer transition-colors',
                              col.center && 'text-center',
                              isSorted ? 'text-amber-400' : 'text-white hover:text-amber-200'
                            )}
                          >
                            {col.label.includes('<br') ? (
                              <span dangerouslySetInnerHTML={{ __html: col.label }} className="inline-block" />
                            ) : (
                              col.label
                            )}
                          </span>
                        {isSorted && (
                          <div className={clsx(
                            "w-4 h-4 rounded-full flex items-center justify-center transition-all",
                            sortDir === 'desc' ? 'rotate-0' : 'rotate-180'
                          )}>
                             <ChevronDown className="w-3 h-3 text-amber-400" />
                          </div>
                        )}
                        {col.filterable && (
                          <div
                            onClick={(e) => handleColFilterClick(col.key, e)}
                            className={clsx(
                              'cursor-pointer w-6 h-6 flex items-center justify-center rounded-lg transition-all',
                              hasFilter ? 'bg-amber-400 text-[#0F172A]' : 'text-slate-500 hover:bg-white/10 hover:text-amber-400',
                              openColFilter === col.key && 'bg-white/10'
                            )}
                            title="Filter values"
                          >
                            <Filter className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                      {hasFilter && <div className="h-px bg-amber-400/50 mt-2 rounded-full mx-1" />}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={activeCols.length + (sendMode === 'manual' ? 1 : 0)} className="py-16 text-center">
                    <div className="text-3xl mb-3 text-slate-600">◎</div>
                    <div className="text-sm font-semibold text-slate-800">No alerts match filters</div>
                    <div className="text-xs text-slate-600 mt-1">Try clearing some filters</div>
                  </td>
                </tr>
              ) : paged.map((row) => (
                <tr
                  key={`${row.Alert_ID}-${row.Week_Index}`}
                  onClick={() => { if (sendMode !== 'manual') setSelectedRow(row) }}
                  className={clsx(
                    'border-b border-slate-200 transition-colors',
                    sendMode === 'manual' && selected.has(row.Alert_ID) ? 'bg-blue-50' : 'hover:bg-slate-50',
                    sendMode !== 'manual' && 'cursor-pointer'
                  )}
                >
                  {sendMode === 'manual' && (
                    <td className="px-3 py-1 align-middle" onClick={e => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.has(row.Alert_ID)}
                        onChange={() => toggleSelect(row.Alert_ID)}
                        className="w-3.5 h-3.5 rounded border-slate-300 bg-white"
                        style={{ accentColor: '#c8a669' }}
                      />
                    </td>
                  )}
                  {activeCols.map(col => (
                    <td key={col.key} className={clsx(
                      'px-3 py-1 text-slate-900 transition-all align-middle',
                      col.center && 'text-center',
                      col.narrow && 'whitespace-nowrap',
                      col.wide && 'max-w-[200px] whitespace-nowrap text-ellipsis overflow-hidden',
                      col.ultraWide && 'min-w-[280px] max-w-[380px] whitespace-normal leading-relaxed text-[11px]'
                    )}>
                      {renderCell(col, row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Column Filter Dropdown */}
      {openColFilter && (
        <ColumnFilterDropdown
          colKey={openColFilter}
          rows={enrichedAlerts}
          colFilters={colFilters}
          setColFilters={(fn) => { setColFilters(fn); setPage(1) }}
          anchorRect={filterAnchor}
          onClose={() => setOpenColFilter(null)}
        />
      )}

      {/* Toast */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 animate-slide-up">
          <div className="panel-featured px-5 py-3.5 flex items-center gap-3 shadow-xl">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Dispatched Successfully</p>
              <p className="text-[11px] text-slate-500">{toastMsg}</p>
            </div>
          </div>
        </div>
      )}

      {/* Row Detail Drawer */}
      {selectedRow && <AlertRowDetail row={selectedRow} onClose={() => setSelectedRow(null)} />}

      {/* Alert Preview Modal */}
      {showPreview && (
        <AlertPreviewModal
          alerts={enrichedAlerts.filter(a => selected.has(a.Alert_ID))}
          onConfirm={handlePreviewConfirm}
          onDiscard={handlePreviewDiscard}
        />
      )}
    </div>
  )
}
