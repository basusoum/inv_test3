import { useState } from 'react'
import { LayoutGrid, ShieldAlert, BarChart3, FileCheck } from 'lucide-react'
import clsx from 'clsx'

const NAV = [
  { id: 'validation', label: 'Data Validation',  desc: 'File Checks & KPIs',icon: FileCheck },
  { id: 'allocation', label: 'Allocation Table', desc: 'Network Overview',  icon: LayoutGrid },
  { id: 'alerts',     label: 'Alert Center',     desc: 'Triage & Dispatch', icon: ShieldAlert },
  { id: 'dashboard',  label: 'Analytics',        desc: 'Metrics & Trends',  icon: BarChart3 },
]

export default function Sidebar({ activeTab, onTabChange, alertCount }) {
  const [hovered, setHovered] = useState(false)

  return (
    <aside
      className="fixed left-0 top-0 bottom-0 flex flex-col z-50 overflow-hidden"
      style={{
        width: hovered ? 260 : 68,
        background: '#1C1B18',
        borderRight: '1px solid rgba(255, 255, 255, 0.06)',
        transition: 'width 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Brand */}
      <div className={clsx('flex items-center gap-3 flex-shrink-0', hovered ? 'h-16 px-4' : 'h-16 justify-center px-0')}>
        <img src="/BD.png" alt="BD" className={clsx('flex-shrink-0 object-contain', hovered ? 'h-8 w-auto' : 'h-12 w-auto max-w-[60px]')} />
        {hovered && (
          <div className="overflow-hidden whitespace-nowrap">
            <h1 className="text-[13px] font-semibold tracking-tight text-white leading-none">Pulse</h1>
            <p className="text-[7.5px] text-zinc-400 font-mono uppercase tracking-[0.15em] mt-1">
              Inventory Intelligence
            </p>
          </div>
        )}
      </div>

      <div className="mx-3 h-px bg-white/[0.06] flex-shrink-0" />

      {/* Navigation */}
      <nav className="flex-1 flex flex-col justify-center gap-0.5">
        {NAV.map(({ id, label, desc, icon: Icon }) => {
          const isActive = activeTab === id
          const showBadge = id === 'alerts' && alertCount > 0
          return (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              title={!hovered ? label : undefined}
              className={clsx(
                'relative flex items-center h-11 transition-all duration-200 group text-left',
                isActive ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'
              )}
            >
              {/* Active left bar */}
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-gold" />
              )}

              {/* Icon — centered in the 68px collapsed area for all items */}
              <div className="flex-shrink-0 flex items-center justify-center" style={{ width: 68 }}>
                <div className="relative">
                  <Icon className={clsx(
                    'w-[18px] h-[18px]',
                    isActive ? 'text-gold' : 'text-zinc-600 group-hover:text-zinc-400'
                  )} />
                  {showBadge && !hovered && (
                    <span className="absolute -top-1.5 -right-2.5 text-[7px] font-bold min-w-[16px] h-[14px] flex items-center justify-center rounded-full bg-coral text-white px-1">
                      {alertCount}
                    </span>
                  )}
                </div>
              </div>

              {/* Labels */}
              <div className={clsx(
                'flex-1 min-w-0 overflow-hidden whitespace-nowrap transition-opacity duration-200',
                hovered ? 'opacity-100' : 'opacity-0'
              )}>
                <div className={clsx(
                  'text-[13px] font-semibold leading-tight',
                  isActive ? 'text-white' : 'text-zinc-300 group-hover:text-zinc-200'
                )}>
                  {label}
                </div>
                <div className={clsx('text-[9px] font-mono mt-0.5', isActive ? 'text-zinc-400' : 'text-zinc-500')}>{desc}</div>
              </div>

              {/* Badge */}
              {showBadge && hovered && (
                <span className={clsx(
                  'flex-shrink-0 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded tabular-nums mr-3',
                  isActive ? 'text-gold bg-gold/10' : 'text-coral'
                )}>
                  {alertCount}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      <div className="mx-3 h-px bg-white/[0.06] flex-shrink-0" />

      {/* Footer — only when expanded */}
      <div className={clsx('px-4 py-4 flex-shrink-0 overflow-hidden whitespace-nowrap', hovered ? 'opacity-100' : 'opacity-0')}>
        <div style={{ borderLeft: '2px solid rgba(200,166,105,0.25)' }} className="pl-3">
          <p className="text-[11px] font-semibold text-zinc-300 leading-tight tracking-tight">Becton Dickinson</p>
          <p className="text-[9px] text-zinc-400 font-mono uppercase tracking-[0.14em] mt-1">Supply Chain Analytics POC</p>
        </div>
      </div>
    </aside>
  )
}
