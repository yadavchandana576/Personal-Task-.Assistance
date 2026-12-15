import { useState } from 'react';
import { BarChart3, Bot, CalendarDays, CheckSquare, Database, Menu, Settings, Sparkles, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { isDemoStorage } from '@/services/supabaseClient';

export type PageId = 'dashboard' | 'tasks' | 'assistant' | 'calendar' | 'settings';

interface NavItem {
  id: PageId;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'assistant', label: 'AI Assistant', icon: Bot },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface LayoutProps {
  page: PageId;
  onNavigate: (page: PageId) => void;
  children: React.ReactNode;
}

export function Layout({ page, onNavigate, children }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col gap-1 px-3">
      {NAV_ITEMS.map((item) => {
        const active = page === item.id;
        return (
          <button
            key={item.id}
            onClick={() => { onNavigate(item.id); setMobileOpen(false); }}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
              active
                ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-md shadow-indigo-200'
                : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
            }`}
          >
            <item.icon className={`h-4.5 w-4.5 h-[18px] w-[18px] transition-transform group-hover:scale-110`} />
            {item.label}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50">
      {/* Mobile header */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-indigo-100/70 bg-white/80 px-4 py-3 backdrop-blur-lg lg:hidden">
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 p-1.5">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-slate-800">Task Assist</span>
        </div>
        <button onClick={() => setMobileOpen(!mobileOpen)} className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50" aria-label="Toggle menu">
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>
      {mobileOpen && (
        <div className="border-b border-indigo-100 bg-white px-2 py-3 lg:hidden animate-fade-in">
          {nav}
        </div>
      )}

      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-indigo-100/70 bg-white/70 backdrop-blur-xl lg:flex">
          <div className="flex items-center gap-2.5 px-5 py-6">
            <div className="rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 p-2 shadow-lg shadow-indigo-200">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-bold leading-tight text-slate-800">Task Assist</p>
              <p className="text-xs text-slate-400">Smart productivity</p>
            </div>
          </div>
          <div className="flex-1">{nav}</div>
          <div className="px-4 pb-5 space-y-2">
            <div className="rounded-xl bg-gradient-to-br from-purple-100 to-indigo-100 p-3 text-xs text-indigo-700">
              Personal Task Assistance
            </div>
            <div className="flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500 ring-1 ring-inset ring-slate-100">
              <Database className="h-3 w-3 shrink-0" />
              {isDemoStorage() ? 'Demo storage: this browser' : 'Synced with Supabase'}
            </div>
          </div>
        </aside>

        <main className="min-h-[calc(100vh-56px)] flex-1 lg:ml-60">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
