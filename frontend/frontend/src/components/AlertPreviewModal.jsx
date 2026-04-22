import { createPortal } from 'react-dom'
import { Eye, X, Send } from 'lucide-react'
import clsx from 'clsx'

const PRI_BADGE = {
  P1: 'bg-rose-50 text-rose-600 border-rose-100',
  P2: 'bg-amber-50 text-amber-600 border-amber-100',
  P3: 'bg-sky-50 text-sky-600 border-sky-100',
}

function formatDate(d) {
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function AlertCard({ alert }) {
  const dispatchDate = formatDate(new Date())
  const priStyle = PRI_BADGE[alert.Priority] || PRI_BADGE.P3

  return (
    <div className="bg-white p-3 mb-2 last:mb-0 rounded-2xl border border-slate-300 shadow-sm">
      {/* Row 1: Alert ID + Date */}
      <div className="flex items-start justify-between mb-2 pb-1.5 border-b border-slate-200">
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{alert.Alert_ID}</span>
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{dispatchDate}</span>
      </div>

      {/* Grid: SKU / Site / Week / Type */}
      <div className="grid grid-cols-2 gap-x-8 gap-y-2 mb-3">
        <div>
          <div className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-0.5">Stock Unit (SKU)</div>
          <div className="text-[12px] font-black text-[#0F172A] tracking-tight">{alert.SKU}</div>
        </div>
        <div>
          <div className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-0.5">Site Location</div>
          <div className="text-[12px] font-bold text-slate-700">{alert.Site}</div>
        </div>
        <div>
          <div className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-0.5">Horizon</div>
          <div className="text-[12px] font-black text-[#0F172A]">W{alert.Week_Index}</div>
        </div>
        <div>
          <div className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-0.5">Priority</div>
          <span className={clsx('text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-lg border shadow-sm', priStyle)}>
            {alert.Priority}
          </span>
        </div>
      </div>

      {/* RCA Summary */}
      {alert.RCA_Summary && (
        <div className="bg-slate-50/50 p-2.5 rounded-xl border border-slate-200">
          <div className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-0.5">Operational Context</div>
          <p className="text-[10px] text-slate-700 leading-tight font-medium">{alert.RCA_Summary}</p>
        </div>
      )}
    </div>
  )
}

export default function AlertPreviewModal({ alerts, onConfirm, onDiscard }) {
  const count = alerts.length

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 z-[9999] backdrop-blur-sm animate-fade-in"
        onClick={onDiscard}
      />

      {/* Modal Wrapper (Scrollable area) */}
      <div
        className="fixed inset-0 z-[10000] flex items-start justify-center p-6 pt-12 pointer-events-none overflow-y-auto custom-scrollbar"
      >
        <div
          className="bg-white pointer-events-auto w-full max-w-lg flex flex-col animate-slide-up shadow-[0_30px_90px_rgba(0,0,0,0.3)] rounded-[2.5rem] border border-slate-300 overflow-hidden"
          style={{ maxHeight: '85vh' }}
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between flex-shrink-0 bg-white">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center flex-shrink-0 shadow-lg">
                <Eye className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <h2 className="text-[18px] font-black text-[#0F172A] leading-tight tracking-tight">
                  Pre-Dispatch Review 
                </h2>
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1.5">{count} Alert{count !== 1 ? 's' : ''} Staged</p>
              </div>
            </div>
            <button
              onClick={onDiscard}
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-50 text-slate-400 hover:text-[#0F172A] hover:bg-amber-400 transition-all ml-3 flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable alert list */}
          <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0 bg-slate-50/30 custom-scrollbar">
            {alerts.map(alert => (
              <AlertCard key={`${alert.Alert_ID}-${alert.Week_Index}`} alert={alert} />
            ))}
          </div>
          {/* Footer actions */}
          <div className="px-5 py-4 border-t border-slate-200 flex items-center justify-end gap-3 flex-shrink-0 bg-white">
            <button
              onClick={onDiscard}
              className="px-6 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest text-slate-400 bg-slate-50 hover:bg-slate-100 hover:text-slate-600 transition-all"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex items-center gap-2 px-8 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest bg-[#0F172A] text-white hover:bg-amber-400 hover:text-[#0F172A] transition-all shadow-lg"
            >
              <Send className="w-4 h-4" />
              Confirm &amp; Dispatch
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  )
}
