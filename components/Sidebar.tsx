'use client';
import { Image, Layers, Moon, LogOut, Trash2, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SidebarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
}

export default function Sidebar({ currentTab, onTabChange }: SidebarProps) {
  const menuItems = [
    { id: 'workspace', icon: Image, label: '创作空间' },
    { id: 'gallery', icon: Layers, label: '资产画廊' },
    { id: 'trash', icon: Trash2, label: '回收站' },
  ];

  return (
    <div className="flex h-full w-[260px] flex-col border-r border-white/5 bg-[#09090b] flex-shrink-0">
      {/* Logo */}
      <div className="h-16 flex items-center px-6">
        <h1 className="text-lg font-bold tracking-[0.2em] text-white flex items-center gap-3">
          <div className="h-5 w-5 bg-white rounded-sm shadow-[0_0_15px_rgba(255,255,255,0.4)]" />
          NEXUS
        </h1>
      </div>

      {/* Menu */}
      <nav className="flex-1 space-y-1 px-4 py-4">
        {menuItems.map((item) => {
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                'group flex w-full items-center rounded-lg px-3 py-2.5 text-xs font-medium tracking-wide transition-all duration-200',
                isActive
                  ? 'bg-zinc-800 text-white shadow-inner'
                  : 'text-zinc-500 hover:bg-zinc-900/50 hover:text-zinc-300'
              )}
            >
              <item.icon
                className={cn(
                  'mr-3 h-4 w-4 transition-colors',
                  isActive
                    ? 'text-white'
                    : 'text-zinc-600 group-hover:text-zinc-400'
                )}
              />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-white/5 space-y-1">
        <button className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-zinc-500 hover:text-white hover:bg-zinc-900/50 rounded-lg transition-all">
          <span className="flex items-center">
            <Moon className="mr-3 h-3.5 w-3.5" /> 主题
          </span>
          <span className="text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-400">
            Auto
          </span>
        </button>
        <button className="flex w-full items-center px-3 py-2 text-xs font-medium text-zinc-500 hover:text-red-400 hover:bg-red-950/10 rounded-lg transition-all">
          <LogOut className="mr-3 h-3.5 w-3.5" />
          退出
        </button>
      </div>
    </div>
  );
}
