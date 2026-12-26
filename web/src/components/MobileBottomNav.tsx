import React from 'react';
import { BarChart3, Box, Compass, GraduationCap, LayoutDashboard } from 'lucide-react';
import { User } from '../types/anatomy';
import { ActiveTab } from './Navbar';
import { useAuth } from '../context/AuthContext';

interface MobileBottomNavProps {
  user: User;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ user, activeTab, onTabChange }) => {
  const { isOnline, isOfflineGuest } = useAuth();
  const isStaff = user.role === 'LECTURER' || user.role === 'ADMIN';
  const showProgressTab = !isStaff && !isOfflineGuest && isOnline && user.role !== 'GUEST';

  const items: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'atlas', label: 'Atlas 3D', icon: <Compass className="h-5 w-5" /> },
    { id: 'studio', label: 'Studio 3D', icon: <Box className="h-5 w-5" /> },
    { id: 'practicum', label: 'Praktikum', icon: <GraduationCap className="h-5 w-5" /> },
    ...(isStaff
      ? [
          {
            id: 'lecturer' as ActiveTab,
            label: user.role === 'ADMIN' ? 'Admin' : 'Dokter',
            icon: <LayoutDashboard className="h-5 w-5" />,
          },
        ]
      : showProgressTab
        ? [{ id: 'progress' as ActiveTab, label: 'Progres', icon: <BarChart3 className="h-5 w-5" /> }]
        : []),
  ];

  return (
    <nav
      aria-label="Navigasi mobile"
      className={`fixed bottom-0 left-0 right-0 z-40 grid ${
        items.length === 3 ? 'grid-cols-3' : 'grid-cols-4'
      } border-t border-ivory-300 bg-white/95 pb-safe backdrop-blur-md lg:hidden`}
    >
      {items.map((item) => {
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onTabChange(item.id)}
            className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-medium transition ${
              active ? 'text-botanical-800' : 'text-slate-500'
            }`}
          >
            <span
              className={`rounded-full px-3 py-1 transition ${
                active ? 'bg-botanical-800/10 text-botanical-800' : ''
              }`}
            >
              {item.icon}
            </span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
