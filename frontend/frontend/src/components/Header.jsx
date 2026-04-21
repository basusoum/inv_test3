import React from 'react';
import { User, Bell } from 'lucide-react';

export default function Header({ userName = 'Narayanaswamy', role = 'Project Manager', onSignOut }) {
  return (
    <header 
      className="w-full flex items-center justify-between px-8 bg-[#FFF2DF] relative overflow-hidden z-[100] mx-auto"
      style={{ height: '90px', maxWidth: '1366px' }}
    >
      <div className="flex items-center gap-6">
        {/* Logo */}
        <div className="flex items-center">
          <img src="/genpact-logo.png" alt="Genpact" className="h-20 w-auto object-contain" />
        </div>

        {/* Separator */}
        <div className="w-[1px] h-12 bg-[#333333] opacity-30" />

        {/* Title */}
        <div className="flex flex-col">
          <h1 className="text-[20px] font-normal text-[#1F2937] tracking-tight">
            Inventory Intelligence
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Notifications */}
        <button className="relative w-11 h-11 flex items-center justify-center rounded-full border border-[#FABE6B] bg-transparent text-[#4B5563] hover:bg-[#FDE6C1] transition-colors group">
          <Bell className="w-5 h-5" />
          <span className="absolute top-[8px] right-[8px] w-3 h-3 bg-[#FF5F5F] border-2 border-[#FFF2DF] rounded-full shadow-sm" />
        </button>

        {/* Profile */}
        <div className="flex items-center gap-3">
          <button 
            onClick={onSignOut}
            title="Sign Out"
            className="w-11 h-11 rounded-full bg-[#FFA500] flex items-center justify-center text-white hover:bg-[#E69500] transition-colors shadow-sm group"
          >
            <User className="w-5 h-5" />
          </button>
          <div className="flex flex-col text-left">
            <span className="text-[16px] font-bold text-[#1F2937] leading-tight">
              {userName}
            </span>
            <span className="text-[13px] font-medium text-[#717171]">
              {role}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
