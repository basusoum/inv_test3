import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { ShieldAlert, Send, CheckCircle, ChevronDown, ChevronUp, Search, Zap, Radio, Columns, X } from 'lucide-react'
import clsx from 'clsx'
import { useAlertContext } from '../context/AlertContext'
import AlertRowDetail from './AlertRowDetail'
import AlertPreviewModal from './AlertPreviewModal'

// ── Constants ─────────────────────────────────────────────────────────────────
const PRI = {
  P1: { badge: 'badge-p1', label: 'Critical',  dot: 'bg-coral' },
  P2: { badge: 'badge-p2', label: 'At-Risk',   dot: 'bg-[#d4a04a]' },
  P3: { badge: 'badge-p3', label: 'Potential', dot: 'bg-steel' },
}

const SCORE_BG = {
  P1: 'linear-gradient(90deg, #e07461, #c75c4a)',
  P2: 'linear-gradient(90deg, #d4a04a, #b8873a)',
  P3: 'linear-gradient(90deg, #8b95a5, #6b7585)',
}

const ALERT_TYPE_STYLE = {
  'Critical MSTN': { bg: 'bg-coral/[0.12]',       text: 'text-coral',     border: 'border-coral/25' },
  'High MSTN':     { bg: 'bg-[#d4a04a]/[0.12]',   text: 'text-[#d4a04a]', border: 'border-[#d4a04a]/25' },
  'High ESTN':     { bg: 'bg-copper/[0.12]',       text: 'text-copper',    border: 'border-copper/25' },
  'Medium MSTN':   { bg: 'bg-gold/[0.10]',         text: 'text-gold',      border: 'border-gold/20' },
  'Low MSTN':      { bg: 'bg-sage/[0.10]',         text: 'text-sage',      border: 'border-sage/20' },
  'Low ESTN':      { bg: 'bg-sage/[0.08]',         text: 'text-sage/80',   border: 'border-sage/15' },
}

const ALL_COLS = [
  { key: 'Priority',       label: 'Priority',   filterable: true  },
  { key: 'Priority_Score', label: 'Score',       mono: true        },
  { key: 'Alert_ID',       label: 'Alert ID',    mono: true        },
  { key: 'SKU',            label: 'SKU',         bold: true, filterable: true },
  { key: 'Site',           label: 'Site',        filterable: true  },
  { key: 'Week_Index',     label: 'Week',        mono: true, filterable: true },
  { key: 'Alert',          label: 'Alert',       filterable: true  },
  { key: 'Alert Type',     label: 'Type',        filterable: true  },
  { key: 'Shortage',       label: 'Shortage',    mono: true        },
  { key: 'Excess',         label: 'Excess',      mono: true        },
  { key: 'MSTN%',          label: 'MSTN%',       mono: true        },
  { key: 'ESTN%',          label: 'ESTN%',       mono: true        },
  { key: '_trend',         label: 'Trend',       mono: true, computed: true },
  { key: 'RCA_Summary',    label: 'RCA',         wide: true        },
]

const DEFAULT_VISIBLE = new Set([
  'Priority', 'Priority_Score', 'Alert_ID', 'SKU', 'Site',
  'Week_Index', 'Alert', 'Alert Type', 'Shortage', 'Excess', 'RCA_Summary',
])

const PAGE_SIZES = [25, 50, 100]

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
      className="w-56 max-h-72 bg-[#252320] border border-zinc-700/50 rounded-xl shadow-2xl flex flex-col overflow-hidden animate-slide-up"
      onClick={e => e.stopPropagation()}
    >
      <div className="p-2.5 border-b border-white/[0.06]">
        <input
          autoFocus
          placeholder="Search values..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full px-2.5 py-1.5 text-[11px] font-mono bg-[#2E2C28] border border-zinc-700/50 rounded-lg text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-gold/40"
        />
      </div>
      <div className="flex gap-1.5 px-2.5 py-1.5 border-b border-white/[0.06]">
        <button onClick={selectAll} className="flex-1 py-1 text-[10px] font-mono font-bold text-gold bg-gold/5 border border-gold/15 rounded-md cursor-pointer hover:bg-gold/10 transition-colors">
          Select All
        </button>
        <button onClick={clearAll} className="flex-1 py-1 text-[10px] font-mono font-bold text-coral bg-coral/5 border border-coral/15 rounded-md cursor-pointer hover:bg-coral/10 transition-colors">
          Clear All
        </button>
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {display.length === 0
          ? <div className="px-3 py-4 text-center text-[11px] text-zinc-600">No matches</div>
          : display.map(val => (
            <label key={val} className="flex items-center gap-2 px-3 py-1.5 cursor-pointer hover:bg-white/[0.05] transition-colors">
              <input
                type="checkbox"
                checked={isChecked(val)}
                onChange={() => toggleValue(val)}
                className="w-3 h-3 rounded flex-shrink-0"
                style={{ accentColor: '#c8a669' }}
              />
              <span className="text-[11px] font-mono text-zinc-300 overflow-hidden text-ellipsis whitespace-nowrap">{val}</span>
            </label>
          ))
        }
      </div>
      <div className="flex items-center justify-between px-2.5 py-2 border-t border-white/[0.06]">
        <span className="text-[10px] font-mono text-zinc-600">
          {current ? `${current.size}/${allValues.length}` : `All ${allValues.length}`}
        </span>
        <button onClick={onClose} className="px-4 py-1 text-[10px] font-mono font-bold bg-gold text-[#09090b] rounded-md hover:bg-gold-bright transition-colors cursor-pointer">
          OK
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
      className="absolute top-9 right-0 z-50 w-52 max-h-80 bg-[#252320] border border-zinc-700/50 rounded-xl shadow-2xl flex flex-col overflow-hidden animate-slide-up"
      onClick={e => e.stopPropagation()}
    >
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-white/[0.06]">
        <span className="text-[9px] font-mono font-bold uppercase tracking-[0.15em] text-zinc-600">Columns</span>
        {hiddenCount > 0 && (
          <button onClick={showAll} className="text-[10px] font-mono font-bold text-gold hover:text-gold-bright transition-colors">
            Show All
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {ALL_COLS.map(col => (
          <label key={col.key} className="flex items-center gap-2 px-3 py-1.5 cursor-pointer hover:bg-white/[0.05] transition-colors">
            <input
              type="checkbox"
              checked={visibleCols.has(col.key)}
              onChange={() => toggle(col.key)}
              className="w-3 h-3 rounded flex-shrink-0"
              style={{ accentColor: '#c8a669' }}
            />
            <span className="text-[11px] font-mono text-zinc-300">{col.label}</span>
          </label>
        ))}
      </div>
      <div className="flex items-center justify-between px-3 py-2 border-t border-white/[0.06]">
        <span className="text-[10px] font-mono text-zinc-600">{visibleCols.size}/{ALL_COLS.length} visible</span>
        <button onClick={onClose} className="px-4 py-1 text-[10px] font-mono font-bold bg-gold text-[#09090b] rounded-md hover:bg-gold-bright transition-colors cursor-pointer">
          OK
        </button>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function AlertTable({ data }) {
  // Top-level filters
  const [priFilter,       setPriFilter]       = useState('all')
  const [skuFilter,       setSkuFilter]       = useState('all')
  const [siteFilter,      setSiteFilter]      = useState('all')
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
  const { sendMode, setSendMode, dispatch } = useAlertContext()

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

  // ── Top-level filter ─────────────────────────────────────────────────────────
  const topFiltered = useMemo(() =>
    enrichedAlerts.filter(a => {
      if (priFilter       !== 'all' && a.Priority        !== priFilter)       return false
      if (skuFilter       !== 'all' && a.SKU             !== skuFilter)       return false
      if (siteFilter      !== 'all' && a.Site            !== siteFilter)      return false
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
    for (const a of topFiltered) if (c[a.Priority] !== undefined) c[a.Priority]++
    return c
  }, [topFiltered])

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

  const handleSend = () => {
    if (sendMode === 'manual') {
      if (!selected.size) return
      setShowPreview(true)
    } else {
      setToastMsg('P1 + P2 alerts dispatched via Power Automate')
      setShowToast(true)
      setTimeout(() => setShowToast(false), 3500)
    }
  }

  const handlePreviewConfirm = () => {
    dispatch([...selected])
    setToastMsg(`${selected.size} alert${selected.size !== 1 ? 's' : ''} dispatched via Power Automate`)
    setSelected(new Set())
    setShowPreview(false)
    setShowToast(true)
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
    setAlertTypeFilter('all'); setWeekFilter('all'); setSearch('')
  }

  const activeTopFilterCount = [
    priFilter !== 'all', skuFilter !== 'all', siteFilter !== 'all',
    alertTypeFilter !== 'all', weekFilter !== 'all', !!search,
  ].filter(Boolean).length

  // ── Cell renderer ────────────────────────────────────────────────────────────
  const renderCell = (col, row) => {
    const val = row[col.key]
    switch (col.key) {
      case 'Priority':
        return <span className={clsx('badge', PRI[row.Priority]?.badge)}>{row.Priority}</span>

      case 'Priority_Score':
        return (
          <div className="flex items-center gap-2">
            <div className="w-14 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${Math.min(100, val || 0)}%`, background: SCORE_BG[row.Priority] || '#52525b' }} />
            </div>
            <span className="font-mono text-[11px] text-zinc-300">{val}</span>
          </div>
        )

      case 'Alert_ID':
        return <span className="font-mono text-[10px] text-zinc-400">{val}</span>

      case 'Week_Index':
        return <span className="font-mono text-zinc-300">W{val}</span>

      case 'Alert Type': {
        const ts = ALERT_TYPE_STYLE[val]
        return ts
          ? <span className={clsx('text-[10px] font-semibold px-2 py-0.5 rounded-md border', ts.bg, ts.text, ts.border)}>{val}</span>
          : <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/[0.05] text-zinc-400 border border-white/[0.06]">{val}</span>
      }

      case 'Shortage':
        return val > 0
          ? <span className="font-mono font-semibold text-coral">{Number(val).toLocaleString()}</span>
          : <span className="text-zinc-700">—</span>

      case 'Excess':
        return val > 0
          ? <span className="font-mono font-semibold text-[#d4a04a]">{Number(val).toLocaleString()}</span>
          : <span className="text-zinc-700">—</span>

      case 'MSTN%': {
        const p = Number(val)
        const c = p < 50 ? 'text-coral' : p < 90 ? 'text-[#d4a04a]' : 'text-sage'
        return <span className={clsx('font-mono text-[11px] font-semibold', c)}>{val}%</span>
      }

      case 'ESTN%': {
        const p = Number(val)
        const c = p > 20 ? 'text-coral' : p > 0 ? 'text-[#d4a04a]' : 'text-zinc-400'
        return <span className={clsx('font-mono text-[11px]', p > 0 && 'font-semibold', c)}>{val}%</span>
      }

      case '_trend': {
        const delta = row._trendDelta
        if (delta == null) return <span className="font-mono text-[10px] text-zinc-500">— no prev</span>
        const c = delta > 5 ? 'text-sage' : delta > 0 ? 'text-sage/70' : delta === 0 ? 'text-zinc-400' : delta > -5 ? 'text-[#d4a04a]' : 'text-coral'
        const arrow = delta > 5 ? '▲' : delta > 0 ? '↗' : delta === 0 ? '→' : delta > -5 ? '↘' : '▼'
        const str   = delta > 0 ? `+${delta}pp` : `${delta}pp`
        return <span className={clsx('font-mono text-[11px] font-semibold', c)}>{arrow} {str}</span>
      }

      case 'RCA_Summary':
        return val
          ? <span className="text-[11px] text-zinc-300 leading-relaxed line-clamp-2">{val}</span>
          : <span className="text-zinc-700">—</span>

      default:
        return val ?? <span className="text-zinc-700">—</span>
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Header */}
      <div className="mb-5 stagger stagger-1">
        <div className="flex items-center gap-3 mb-1">
          <ShieldAlert className="w-5 h-5 text-coral flex-shrink-0" />
          <div>
            <h2 className="text-2xl font-bold tracking-tight font-display">Alert Center</h2>
            <p className="text-xs text-zinc-400 mt-0.5 font-mono">
              {colFiltered.length} of {alerts.length} alerts · Triage, analyze, and dispatch
            </p>
          </div>
        </div>
      </div>

      {/* Priority Quick Stats */}
      <div className="flex items-center gap-3 mb-4 stagger stagger-2">
        {Object.entries(PRI).map(([key, { label, dot }]) => (
          <button
            key={key}
            onClick={() => setPriFilter(priFilter === key ? 'all' : key)}
            className={clsx(
              'glass-inner px-4 py-2.5 flex items-center gap-2.5 cursor-pointer transition-all duration-200',
              priFilter === key ? 'ring-1 ring-gold/25 bg-gold/[0.04]' : 'hover:bg-white/[0.04]'
            )}
          >
            <div className={clsx('w-2 h-2 rounded-full flex-shrink-0', dot)} />
            <span className="text-[9px] font-mono font-bold text-zinc-600">{key}</span>
            <span className="text-xs font-semibold text-zinc-300">{label}</span>
            <span className="text-sm font-bold text-white font-mono">{priCounts[key]}</span>
          </button>
        ))}
        {priFilter !== 'all' && (
          <button onClick={() => setPriFilter('all')} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
            Clear
          </button>
        )}
      </div>

      {/* Send Communication Panel */}
      <div className="panel-featured p-5 mb-4 stagger stagger-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gold/10 flex items-center justify-center">
              <Send className="w-3.5 h-3.5 text-gold" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Send Communication</h3>
              <p className="text-[10px] text-zinc-400 font-mono">Dispatch alerts via Power Automate integration</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setSendMode('auto')}
                className={clsx(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                  sendMode === 'auto' ? 'bg-sage/10 text-sage ring-1 ring-sage/20' : 'text-zinc-500 hover:text-zinc-300'
                )}
              >
                <Zap className="w-3 h-3" />
                Automatic
              </button>
              <button
                onClick={() => { setSendMode('manual'); setSelected(new Set()); }}
                className={clsx(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                  sendMode === 'manual' ? 'bg-gold/10 text-gold ring-1 ring-gold/20' : 'text-zinc-500 hover:text-zinc-300'
                )}
              >
                <Radio className="w-3 h-3" />
                Manual
              </button>
            </div>
            <button onClick={handleSend} className="btn-primary flex items-center gap-2 text-xs">
              <Send className="w-3 h-3" />
              {sendMode === 'auto' ? 'Dispatch All P1+P2' : `Send Selected (${selected.size})`}
            </button>
          </div>
        </div>
        {sendMode === 'manual' && selected.size > 0 && (
          <div className="mt-3 pt-3 border-t border-zinc-700/30 flex items-center gap-2 text-xs text-zinc-400">
            <Radio className="w-3 h-3 text-gold" />
            {selected.size} alert{selected.size !== 1 ? 's' : ''} selected
            <button onClick={() => setSelected(new Set())} className="ml-2 text-zinc-600 hover:text-zinc-400 underline transition-colors">
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2.5 mb-3 flex-wrap stagger stagger-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
          <input
            type="text"
            placeholder="Search ID, SKU, site, alert..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="input-dark pl-9 w-52"
          />
        </div>
        <select value={alertTypeFilter} onChange={e => { setAlertTypeFilter(e.target.value); setPage(1) }} className="select-dark">
          <option value="all">All Types</option>
          {alertTypes.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={weekFilter} onChange={e => { setWeekFilter(e.target.value); setPage(1) }} className="select-dark">
          <option value="all">All Weeks</option>
          {weeks.map(w => <option key={w} value={String(w)}>Week {w}</option>)}
        </select>
        <select value={skuFilter} onChange={e => { setSkuFilter(e.target.value); setPage(1) }} className="select-dark">
          <option value="all">All SKUs</option>
          {skus.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={siteFilter} onChange={e => { setSiteFilter(e.target.value); setPage(1) }} className="select-dark">
          <option value="all">All Sites</option>
          {sites.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        {(activeTopFilterCount > 0 || activeColFilterCount > 0) && (
          <button
            onClick={() => { resetTopFilters(); clearAllColFilters() }}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-coral bg-coral/8 border border-coral/15 hover:bg-coral/12 transition-colors"
          >
            <X className="w-3 h-3" />
            Clear {activeTopFilterCount + activeColFilterCount}
          </button>
        )}
      </div>

      {/* Pagination + Controls Bar */}
      <div className="flex items-center justify-between mb-2 text-[11px] font-mono text-zinc-600">
        {/* Left: row count + page size */}
        <div className="flex items-center gap-3">
          <span>
            {totalRows === 0 ? 'No rows' : `${((safePage - 1) * pageSize) + 1}–${Math.min(safePage * pageSize, totalRows)} of ${totalRows.toLocaleString()} rows`}
          </span>
          <div className="flex items-center gap-1">
            <span className="text-zinc-700 text-[10px]">Show</span>
            {PAGE_SIZES.map(s => (
              <button
                key={s}
                onClick={() => { setPageSize(s); setPage(1) }}
                className={clsx(
                  'px-2 py-0.5 rounded text-[10px] border transition-all cursor-pointer',
                  s === pageSize ? 'border-gold/40 bg-gold/8 text-gold font-bold' : 'border-white/[0.08] text-zinc-600 hover:text-zinc-400'
                )}
              >{s}</button>
            ))}
          </div>
          {activeColFilterCount > 0 && (
            <button
              onClick={clearAllColFilters}
              className="px-2.5 py-0.5 rounded text-[10px] border border-[#d4a04a]/20 bg-[#d4a04a]/8 text-[#d4a04a] font-bold cursor-pointer hover:bg-[#d4a04a]/12 transition-colors"
            >
              Clear {activeColFilterCount} column filter{activeColFilterCount > 1 ? 's' : ''}
            </button>
          )}
        </div>
        {/* Right: nav + jump + column toggle */}
        <div className="flex items-center gap-1.5">
          {[['«', 1], ['‹', safePage - 1]].map(([lbl, target], i) => {
            const disabled = target < 1 || target === safePage
            return (
              <button key={i} onClick={() => setPage(target)} disabled={disabled}
                className={clsx('w-7 h-7 flex items-center justify-center rounded-lg border text-[12px] transition-colors',
                  disabled ? 'border-white/[0.06] text-zinc-700 cursor-default' : 'border-zinc-700 text-zinc-400 hover:border-zinc-600 cursor-pointer')}>
                {lbl}
              </button>
            )
          })}
          <span className="px-2 text-zinc-500">{safePage}/{totalPages}</span>
          {[['›', safePage + 1], ['»', totalPages]].map(([lbl, target], i) => {
            const disabled = target > totalPages || target === safePage
            return (
              <button key={i} onClick={() => setPage(target)} disabled={disabled}
                className={clsx('w-7 h-7 flex items-center justify-center rounded-lg border text-[12px] transition-colors',
                  disabled ? 'border-white/[0.06] text-zinc-700 cursor-default' : 'border-zinc-700 text-zinc-400 hover:border-zinc-600 cursor-pointer')}>
                {lbl}
              </button>
            )
          })}
          <input
            placeholder="#"
            className="w-10 text-center px-1 py-1 bg-[#2E2C28] border border-white/[0.08] rounded-lg text-[10px] font-mono text-zinc-400 focus:border-gold/40 focus:outline-none"
            onKeyDown={e => {
              if (e.key === 'Enter') {
                const p = parseInt(e.target.value)
                if (p >= 1 && p <= totalPages) setPage(p)
                e.target.value = ''
              }
            }}
          />
          {/* Column visibility */}
          <div className="relative ml-1">
            <button
              onClick={() => setShowColToggle(v => !v)}
              title="Show/hide columns"
              className={clsx(
                'w-7 h-7 flex items-center justify-center rounded-lg border transition-all cursor-pointer',
                visibleCols.size < ALL_COLS.length
                  ? 'border-gold/30 bg-gold/8 text-gold'
                  : 'border-white/[0.08] text-zinc-600 hover:border-zinc-700 hover:text-zinc-400'
              )}
            >
              <Columns className="w-3.5 h-3.5" />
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

      {/* Table */}
      <div className="glass overflow-hidden flex-1 min-h-0 flex flex-col">
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full text-[12px]">
            <thead className="sticky top-0 z-20" style={{ background: '#252320' }}>
              <tr className="border-b border-white/[0.06]">
                {sendMode === 'manual' && (
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      checked={selected.size === paged.length && paged.length > 0}
                      onChange={() => {
                        if (selected.size === paged.length) setSelected(new Set())
                        else setSelected(new Set(paged.map(a => a.Alert_ID)))
                      }}
                      className="w-3.5 h-3.5 rounded border-zinc-600 bg-zinc-800"
                      style={{ accentColor: '#c8a669' }}
                    />
                  </th>
                )}
                {activeCols.map(col => {
                  const isSorted   = sortField === col.key
                  const hasFilter  = !!colFilters[col.key]
                  return (
                    <th key={col.key} className={clsx('px-3 py-3 text-left select-none', col.wide && 'min-w-[200px]')}>
                      <div className="flex items-center gap-1.5">
                        <span
                          onClick={() => handleSort(col.key)}
                          className={clsx(
                            'text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors',
                            isSorted ? 'text-gold' : 'text-zinc-300 hover:text-zinc-200'
                          )}
                        >
                          {col.label}
                          {isSorted && <span className="ml-1 text-[9px]">{sortDir === 'desc' ? '↓' : '↑'}</span>}
                        </span>
                        {col.filterable && (
                          <span
                            onClick={(e) => handleColFilterClick(col.key, e)}
                            className={clsx(
                              'cursor-pointer text-[11px] px-0.5 py-px rounded transition-colors leading-none',
                              hasFilter ? 'text-gold' : 'text-zinc-700 hover:text-zinc-400',
                              openColFilter === col.key && 'bg-zinc-700/30'
                            )}
                            title="Filter column"
                          >▼</span>
                        )}
                      </div>
                      {hasFilter && <div className="h-px bg-gold/35 mt-1 rounded-full" />}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={activeCols.length + (sendMode === 'manual' ? 1 : 0)} className="py-16 text-center">
                    <div className="text-3xl mb-3 text-zinc-700">◎</div>
                    <div className="text-sm font-semibold text-zinc-500">No alerts match filters</div>
                    <div className="text-xs text-zinc-700 mt-1">Try clearing some filters</div>
                  </td>
                </tr>
              ) : paged.map((row) => (
                <tr
                  key={`${row.Alert_ID}-${row.Week_Index}`}
                  onClick={() => { if (sendMode !== 'manual') setSelectedRow(row) }}
                  className={clsx(
                    'border-b border-white/[0.04] transition-colors',
                    sendMode === 'manual' && selected.has(row.Alert_ID) ? 'bg-gold/[0.05]' : 'hover:bg-white/[0.03]',
                    sendMode !== 'manual' && 'cursor-pointer'
                  )}
                >
                  {sendMode === 'manual' && (
                    <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.has(row.Alert_ID)}
                        onChange={() => toggleSelect(row.Alert_ID)}
                        className="w-3.5 h-3.5 rounded border-zinc-600 bg-zinc-800"
                        style={{ accentColor: '#c8a669' }}
                      />
                    </td>
                  )}
                  {activeCols.map(col => (
                    <td key={col.key} className={clsx('px-3 py-2.5', col.wide && 'max-w-[260px]')}>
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
            <CheckCircle className="w-5 h-5 text-sage" />
            <div>
              <p className="text-sm font-semibold text-white">Dispatched Successfully</p>
              <p className="text-[11px] text-zinc-500">{toastMsg}</p>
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
