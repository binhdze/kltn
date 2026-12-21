import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Menu, X, Bell } from 'lucide-react';

export default function TopHeader({ 
  title = 'VinTravel', 
  showMenu = true, 
  onMenuClick = () => {},
  user = null,
  onUserClick = () => {},
}) {
  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6">
      <div className="flex items-center gap-3">
        {showMenu && (
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
          >
            <Menu size={24} />
          </button>
        )}
        <span className="font-bold text-[#0A68FF] text-lg">{title}</span>
      </div>

      <div className="flex items-center gap-2">
        <button className="relative p-2 hover:bg-gray-100 rounded-lg">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </button>
        
        {user && (
          <button
            onClick={onUserClick}
            className="flex items-center gap-2 p-1.5 hover:bg-gray-100 rounded-lg"
          >
            <div className="w-8 h-8 bg-[#0A68FF] rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-medium">
                {user.name?.charAt(0)?.toUpperCase() || 'U'}
              </span>
            </div>
          </button>
        )}
      </div>
    </header>
  );
}
