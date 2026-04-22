import React from 'react';
import { LayoutGrid, Upload, ShieldAlert, BarChart3 } from 'lucide-react';
import clsx from 'clsx';

const NAV_ITEMS = [
  { id: 'validation', label: 'Data Source',  icon: Upload },
  { id: 'allocation', label: 'Allocation',   icon: LayoutGrid },
  { id: 'alerts',     label: 'Alert Centre', icon: ShieldAlert },
  { id: 'dashboard',  label: 'Analytics',    icon: BarChart3 },
];

export default function NavigationBar({ activeTab, onTabChange, isProcessed, userRole }) {
  const filteredNav = NAV_ITEMS.filter(item => {
    // Hide 'Data Source' (validation) for Supply Chain Planner (receiver role)
    if (userRole === 'receiver' && item.id === 'validation') return false;
    return true;
  });

  return (
    <nav className="w-full bg-[#1F2937] h-8 flex items-center px-8 z-[90] shadow-md">
      <div className="flex items-center gap-1">
        {filteredNav.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          const isDisabled = id !== 'validation' && !isProcessed;

          return (
            <button
              key={id}
              onClick={() => !isDisabled && onTabChange(id)}
              disabled={isDisabled}
              className={clsx(
                'relative flex items-center gap-2 px-6 h-8 transition-all duration-200 group border-b-2',
                isActive 
                  ? 'border-[#FFA500] text-[#FFA500] bg-white/5' 
                  : `border-transparent ${isProcessed ? 'text-white' : 'text-slate-400'} hover:text-white hover:bg-white/5`,
                isDisabled && 'opacity-30 cursor-not-allowed'
              )}
            >
              <Icon className={clsx(
                'w-4 h-4',
                isActive ? 'text-[#FFA500]' : (isProcessed ? 'text-white' : 'text-slate-400 group-hover:text-white')
              )} />
              <span className="text-[12px] font-bold tracking-wide">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
