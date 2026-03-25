import { useState, useMemo, useEffect, Fragment } from 'react'
import { Search, Building2, Warehouse, Table2 } from 'lucide-react'
import clsx from 'clsx'

const CAT = {
  Inv:    { bg: 'bg-gold/[0.04]',   text: 'text-gold/80',   accent: 'border-l-gold/20' },
  Demand: { bg: 'bg-copper/[0.04]', text: 'text-copper/80', accent: 'border-l-copper/20' },
  Supply: { bg: 'bg-sage/[0.04]',   text: 'text-sage/80',   accent: 'border-l-sage/20' },
  '':     { bg: '',                  text: 'text-zinc-500',  accent: 'border-l-zinc-700/20' },
}

const PAGE_SIZES = [8, 12, 20, 50]

function formatVal(val, figureName) {
  if (val === '' || val === null || val === undefined) return '\u2014'
  const n = Number(val)
  if (isNaN(n)) return val
  if (figureName?.includes('%')) return (n * 100).toFixed(0) + '%'
  if (Number.isInteger(n)) return n.toLocaleString()
  return n.toLocaleString(undefined, { maximumFractionDigits: 1 })
}

function formatWeekHeader(dateStr) {
  try {
    const d = new Date(dateStr + 'T00:00:00')
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  } catch {
    return dateStr
  }
}

export default function AllocationTable({ data }) {
  const [skuFilter, setSkuFilter] = useState('all')
  const [siteFilter, setSiteFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [collapsedBlocks, setCollapsedBlocks] = useState(new Set())
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)

  const { blocks, skus, sites, weekCols } = useMemo(() => {
    if (!data?.length) return { blocks: [], skus: [], sites: [], weekCols: [] }

    const fixed = new Set(['SKU', 'Site', 'SKU Desc', 'Site Desc', 'Site Type', 'Figure Name', 'Category'])
    const weekCols = Object.keys(data[0]).filter(k => !fixed.has(k))

    const blockMap = new Map()
    for (const row of data) {
      if (!row['Figure Name']) continue
      const key = `${row.SKU}|${row.Site}`
      if (!blockMap.has(key)) {
        blockMap.set(key, {
          sku: row.SKU, site: row.Site,
          skuDesc: row['SKU Desc'], siteDesc: row['Site Desc'],
          siteType: row['Site Type'], rows: [],
        })
      }
      blockMap.get(key).rows.push(row)
    }

    const blocks = [...blockMap.values()]
    return {
      blocks,
      skus: [...new Set(blocks.map(b => b.sku))].sort(),
      sites: [...new Set(blocks.map(b => b.site))].sort(),
      weekCols,
    }
  }, [data])

  const filtered = useMemo(() => {
    return blocks
      .filter(b => {
        if (skuFilter !== 'all' && b.sku !== skuFilter) return false
        if (siteFilter !== 'all' && b.site !== siteFilter) return false
        if (search) {
          const s = search.toLowerCase()
          return b.sku.toLowerCase().includes(s) ||
                 b.site.toLowerCase().includes(s) ||
                 (b.skuDesc || '').toLowerCase().includes(s) ||
                 (b.siteDesc || '').toLowerCase().includes(s)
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
  }, [blocks, skuFilter, siteFilter, search])

  useEffect(() => {
    setPage(1)
  }, [skuFilter, siteFilter, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pagedBlocks = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  )
  const pageStart = filtered.length === 0 ? 0 : ((safePage - 1) * pageSize) + 1
  const pageEnd = Math.min(safePage * pageSize, filtered.length)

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
          <Table2 className="w-5 h-5 text-gold flex-shrink-0" />
          <div>
            <h2 className="text-2xl font-bold tracking-tight font-display text-zinc-100">Allocation Table</h2>
            <p className="text-xs text-zinc-400 mt-0.5 font-mono">
              POC Network Overview &mdash; {filtered.length} of {blocks.length} SKU-Site blocks
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-5 flex-wrap stagger stagger-2">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search SKU, site, description..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-dark"
          />
        </div>
        <select value={skuFilter} onChange={e => setSkuFilter(e.target.value)} className="select-dark">
          <option value="all">All SKUs ({skus.length})</option>
          {skus.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={siteFilter} onChange={e => setSiteFilter(e.target.value)} className="select-dark">
          <option value="all">All Sites ({sites.length})</option>
          {sites.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="flex items-center justify-between gap-3 mb-3 text-[11px] font-mono text-zinc-400 stagger stagger-3 flex-wrap">
        <span>
          {filtered.length === 0
            ? 'No blocks'
            : `${pageStart}-${pageEnd} of ${filtered.length.toLocaleString()} blocks`}
        </span>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="text-zinc-500 text-[10px]">Show</span>
            {PAGE_SIZES.map(size => (
              <button
                key={size}
                onClick={() => { setPageSize(size); setPage(1) }}
                className={clsx(
                  'px-2 py-0.5 rounded text-[10px] border transition-all cursor-pointer',
                  size === pageSize ? 'border-gold/30 bg-gold/[0.06] text-gold font-bold' : 'border-white/[0.06] text-zinc-400 hover:text-zinc-300'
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
                safePage === 1 ? 'border-white/[0.04] text-zinc-500 cursor-default' : 'border-white/[0.08] text-zinc-300 hover:border-white/[0.12]'
              )}
            >
              Prev
            </button>
            <span className="px-1 text-zinc-400">{safePage}/{totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className={clsx(
                'px-2 py-1 rounded-lg border transition-colors',
                safePage === totalPages ? 'border-white/[0.04] text-zinc-500 cursor-default' : 'border-white/[0.08] text-zinc-300 hover:border-white/[0.12]'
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
              <tr style={{ background: '#252320' }}>
                <th className="sticky left-0 z-40 px-4 py-3 text-left font-semibold text-zinc-300 uppercase tracking-wider text-[10px] min-w-[200px] border-b border-white/[0.06]" style={{ background: '#252320' }}>
                  Figure Name
                </th>
                {weekCols.map(w => (
                  <th key={w} className="px-3 py-3 text-right font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap min-w-[88px] border-b border-white/[0.06]">
                    <div className="text-zinc-300">{formatWeekHeader(w)}</div>
                    <div className="text-[9px] text-zinc-500 font-normal mt-0.5">{w}</div>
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
                            isFactory ? 'bg-gold/[0.1] text-gold/80' : 'bg-copper/[0.1] text-copper/80'
                          )}>
                            {isFactory ? <Building2 className="w-3.5 h-3.5" /> : <Warehouse className="w-3.5 h-3.5" />}
                          </div>
                          <span className="font-bold text-[13px] text-zinc-300">{block.sku}</span>
                          <span className="text-zinc-700">|</span>
                          <span className="font-medium text-zinc-400">{block.site}</span>
                          <span className={clsx(
                            'text-[9px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider',
                            isFactory ? 'bg-gold/[0.08] text-gold/70' : 'bg-copper/[0.08] text-copper/70'
                          )}>
                            {block.siteType}
                          </span>
                          <span className="text-[11px] text-zinc-400 hidden lg:inline">{block.skuDesc}</span>
                          <span className="text-[11px] text-zinc-400 ml-auto hidden xl:inline">{block.siteDesc}</span>
                          <svg className={clsx('w-4 h-4 text-zinc-600 transition-transform', !collapsed && 'rotate-180')} fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                            isKeyMetric ? 'text-gold font-semibold' : s.text
                          )} style={{ background: isKeyMetric ? '#2A2720' : '#252320' }}>
                            {figureName}
                          </td>
                          {weekCols.map(w => {
                            const raw = row[w]
                            const formatted = formatVal(raw, figureName)
                            const num = Number(raw)
                            const isNeg = !isNaN(num) && num < 0
                            const isZero = num === 0

                            return (
                              <td key={w} className={clsx(
                                'px-3 py-[6px] text-right tabular-nums font-mono text-[11px]',
                                isKeyMetric
                                  ? 'text-gold/90 font-semibold'
                                  : isNeg ? 'text-red-400' : isZero ? 'text-zinc-600' : 'text-zinc-300'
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
    </div>
  )
}
