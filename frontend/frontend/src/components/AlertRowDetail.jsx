import clsx from 'clsx'
import { useState, useEffect } from 'react'


// ── Static fallback (used when AI agent is unreachable) ───────────────────────

const URGENCY = {
  critical: { bg: 'bg-rose-50',        border: 'border-rose-100',         text: 'text-rose-500'       },
  high:     { bg: 'bg-amber-500/8',     border: 'border-amber-500/15',     text: 'text-amber-500'      },
  medium:   { bg: 'bg-white/40',        border: 'border-slate-100',        text: 'text-slate-600'      },
  low:      { bg: 'bg-emerald-50',      border: 'border-emerald-100',      text: 'text-emerald-600'    },
}

// ── Sub-components ────────────────────────────────────────────────────────────
function Section({ title, children }) {
  return (
    <div className="mb-6 rounded-[1.5rem] p-5 border border-slate-100 bg-white shadow-sm font-funnel">
      <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4 pb-3 border-b border-white/5">
        {title}
      </div>
      {children}
    </div>
  )
}

function FlowBox({ label, value, accent, sub }) {
  return (
    <div className="text-center flex-1">
      <div className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-2 leading-none">{label}</div>
      <div
        className="rounded-xl p-3"
        style={{ background: accent ? `${accent}08` : '#F8FAFC', border: `1px solid ${accent || 'rgba(0,0,0,0.06)'}` }}
      >
        <div className="font-black text-[16px] leading-tight" style={{ color: accent || '#0F172A' }}>
          {Number(value || 0).toLocaleString()}
        </div>
        {sub && <div className="text-[9px] font-bold text-slate-500 mt-1 uppercase tracking-tight">{sub}</div>}
      </div>
    </div>
  )
}

function FlowOp({ symbol, color }) {
  return (
    <div className="flex items-center pt-4 font-mono text-[16px] font-bold flex-shrink-0" style={{ color }}>
      {symbol}
    </div>
  )
}

function ProgressBar({ label, value, colorFn, dimmed, note }) {
  const pct = Math.min(100, Math.max(0, value || 0))
  const color = dimmed ? '#94A3B8' : colorFn(pct)
  return (
    <div className="mb-5 last:mb-0">
      <div className="flex justify-between mb-2">
        <span className="text-[9px] font-black uppercase tracking-[0.1em] text-slate-500">{label}</span>
        <span className="text-[12px] font-black" style={{ color }}>{value}%</span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden shadow-inner">
        <div
          className="h-full rounded-full transition-all duration-1000"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      {note && <p className="text-[9px] font-bold text-slate-400 mt-2 italic px-1">{note}</p>}
    </div>
  )
}

const PRI_COLOR = { P1: '#F43F5E', P2: '#F59E0B', P3: '#38BDF8' }
const PRI_BG    = { P1: '#FFF1F2', P2: '#FFFBEB', P3: '#F0F9FF' }

// ── Main Component ────────────────────────────────────────────────────────────
export default function AlertRowDetail({ row, onClose }) {
  if (!row) return null

  const p        = row.Priority
  const opening  = row['Start Inventory'] || 0
  const supply   = row['Total Supply']    || 0
  const demand   = row['Total Forecast/Order'] || row['Total Demand'] || 0
  const closing  = row['End. Inventory'] || 0
  const ss       = row['Target Safety Stock (in Units)'] || 0
  const maxStock = row['Target Max Stock (in Units)']    || 0
  const lt       = row['Lead Time']

  const closingColor  = closing < 0 ? '#F43F5E' : closing < ss ? '#F59E0B' : closing > maxStock ? '#F59E0B' : '#10B981'
  const closingStatus = closing < ss ? 'BELOW SAFETY' : closing > maxStock ? 'ABOVE MAX' : 'HEALTHY'


  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />

      {/* Drawer */}
      <div
        className="fixed right-0 top-0 bottom-0 w-[460px] flex flex-col z-50 slide-in-right"
        style={{ background: '#FFFFFF', borderLeft: '1px solid rgba(255, 255, 255, 0.08)' }}
      >
        {/* Header */}
        <div className="px-6 py-5 flex items-start justify-between bg-white border-b border-slate-100 font-funnel">
          <div>
            <div className="font-black text-[18px] text-[#0F172A] tracking-tight">{row.SKU}</div>
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
              {row.Site} · {row['Site Type'] || 'DC'} · W{row.Week_Index}
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 text-slate-400 hover:text-[#0F172A] hover:bg-amber-400 transition-all text-sm shadow-sm"
          >
            ✕
          </button>
        </div>

        {/* Priority + Alert badges */}
        <div className="px-6 py-4 flex items-center gap-3 flex-wrap border-b border-slate-50 bg-slate-50/30">
          <button onClick={onClose} className="px-6 py-2 text-[10px] font-black uppercase tracking-widest bg-[#0F172A] text-white rounded-xl hover:bg-amber-400 hover:text-[#0F172A] transition-all cursor-pointer shadow-lg">
            Done
          </button>
          <span
            className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border shadow-sm"
            style={{ background: PRI_BG[p], color: PRI_COLOR[p], borderColor: `${PRI_COLOR[p]}30` }}
          >
            {p}
          </span>
          <span
            className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border shadow-sm"
            style={{ background: PRI_BG[p], color: PRI_COLOR[p], borderColor: `${PRI_COLOR[p]}20` }}
          >
            {row.Alert}
          </span>
          {row.Alert_ID && (
            <span className="text-[9px] font-bold text-slate-400 bg-white border border-slate-100 px-3 py-1.5 rounded-lg shadow-sm">
              {row.Alert_ID}
            </span>
          )}
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto p-4">

          {/* Inventory Flow */}
          <Section title={`Inventory Lifecycle — Week ${row.Week_Index}`}>
            <div className="flex items-start gap-2 mb-4">
              <FlowBox label="Opening"  value={opening} />
              <FlowOp  symbol="+"  color="#10B981" />
              <FlowBox label="Supply"   value={supply}  accent={supply > 0 ? '#10B981' : null} />
              <FlowOp  symbol="−"  color="#F43F5E" />
              <FlowBox label="Demand"   value={demand}  accent="#F43F5E" />
              <FlowOp  symbol="="  color="#94A3B8" />
              <FlowBox label="Closing"  value={closing} accent={closingColor} sub={closingStatus} />
            </div>
            <div className="flex gap-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">
              <span>Safety: <strong className="text-[#0F172A]">{ss.toLocaleString()}</strong></span>
              <span>Capacity: <strong className="text-[#0F172A]">{maxStock.toLocaleString()}</strong></span>
              {lt != null && <span>LeadTime: <strong className="text-[#0F172A]">{lt}w</strong></span>}
            </div>
          </Section>

          {/* Health Scores */}
          <Section title="Intelligence Health Metrics">
            <ProgressBar
              label="MSTN — Shortage Index (Target 100%)"
              value={row['MSTN%']}
              colorFn={p => p < 50 ? '#F43F5E' : p < 90 ? '#F59E0B' : '#10B981'}
              dimmed={closing > maxStock}
            />
            <ProgressBar
              label="ESTN — Overflow Index (Target 0%)"
              value={row['ESTN%']}
              colorFn={p => p > 20 ? '#F43F5E' : p > 0 ? '#F59E0B' : '#64748B'}
              dimmed={closing < ss}
            />
          </Section>

          {/* Shortage / Excess callouts */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            {[
              { label: 'Shortage', value: row.Shortage || 0, unit: 'units', active: (row.Shortage || 0) > 0, color: '#F43F5E', bg: 'rgba(244,63,94,0.05)', border: 'rgba(244,63,94,0.15)' },
              { label: 'Excess',   value: row.Excess   || 0, unit: 'units', active: (row.Excess   || 0) > 0, color: '#F59E0B', bg: 'rgba(245,158,11,0.05)',  border: 'rgba(245,158,11,0.15)'  },
              { label: 'OOS Value', value: Number(row['Out of stock Value($)'] || 0), unit: '$', active: Number(row['Out of stock Value($)'] || 0) > 0, color: '#F43F5E', bg: 'rgba(244,63,94,0.05)', border: 'rgba(244,63,94,0.15)' },
              { label: 'Excess Val', value: Number(row['Excess and over($)']   || 0), unit: '$', active: Number(row['Excess and over($)']   || 0) > 0, color: '#F59E0B', bg: 'rgba(245,158,11,0.05)',  border: 'rgba(245,158,11,0.15)'  },
            ].map(({ label, value, unit, active, color, bg, border }) => (
              <div
                key={label}
                className="rounded-xl p-3"
                style={{ background: active ? bg : '#F8FAFC', border: `1px solid ${active ? border : 'rgba(0, 0, 0, 0.06)'}` }}
              >
                <div className="text-[8px] font-mono uppercase tracking-[0.15em] text-slate-600 mb-1">{label}</div>
                <div className="font-mono text-[18px] font-bold leading-none" style={{ color: active ? color : '#52525b' }}>
                  {unit === '$' ? '$' : ''}{Number(value).toLocaleString()}
                  <span className="text-[9px] font-normal text-slate-500 ml-1">{unit === '$' ? '' : unit}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Agentic RCA */}
          {row.Agentic_RCA && (
            <Section title="Agentic Intelligence Insights">
              <div
                className="rounded-2xl p-5 text-[12px] leading-relaxed text-[#0F172A] relative overflow-hidden bg-amber-50/50 border-l-4 border-amber-400 font-medium"
              >
                {row.Agentic_RCA}
              </div>
            </Section>
          )}


        </div>
      </div>
    </>
  )
}
