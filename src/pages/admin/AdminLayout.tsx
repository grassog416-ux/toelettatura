import React, { useState } from 'react';
import { Link, NavLink, Navigate, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AdminDataProvider, useAdminData } from '../../context/AdminDataContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { BrandLogo } from '../../components/BrandLogo';

const SIDEBAR_LINKS = [
  { to: '/admin', end: true, label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/prenotazioni', end: false, label: 'Prenotazioni', icon: CalendarDays },
  { to: '/admin/clienti', end: false, label: 'Clienti', icon: Users },
  { to: '/admin/inventario', end: false, label: 'Inventario', icon: Package },
  { to: '/admin/servizi-orari', end: false, label: 'Servizi e orari', icon: Clock },
  { to: '/admin/galleria', end: false, label: 'Galleria', icon: ImageIcon },
  { to: '/admin/impostazioni', end: false, label: 'Impostazioni', icon: Settings },
];

const MOBILE_BOTTOM_LINKS = [
  { to: '/admin', end: true, label: 'Oggi', icon: LayoutDashboard },
  { to: '/admin/prenotazioni', end: false, label: 'Agenda', icon: CalendarDays },
  { to: '/admin/clienti', end: false, label: 'Clienti', icon: Users },
  { to: '/admin/inventario', end: false, label: 'Magazzino', icon: Package },
];

function AdminShell({ children }: { children: React.ReactNode }) {
  const { businessInfo, adminSession, logoutAdmin } = useApp();
  const { pendingCount, lowStockProducts, loadError, reloadAdminData } = useAdminData();
  const [moreOpen, setMoreOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutAdmin();
    navigate('/area-riservata');
  };

  return (
    <div className="min-h-screen bg-[#F5F7F8] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <Link to="/admin">
            <BrandLogo name={businessInfo.name} logoUrl={businessInfo.logo_url} size="sm" />
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu gestione">
          {SIDEBAR_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.to === '/admin/prenotazioni' && pendingCount > 0 && (
                      <span
                        className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-md ${
                          isActive ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {pendingCount}
                      </span>
                    )}
                    {item.to === '/admin/inventario' && lowStockProducts.length > 0 && (
                      <span
                        className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-md ${
                          isActive ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {lowStockProducts.length}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-1.5">
          <Link
            to="/"
            className="min-h-[44px] flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            Vai al sito pubblico
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-rose-700 hover:bg-rose-50"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Esci
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Admin Header */}
        <header className="sticky top-0 z-20 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden font-display font-extrabold text-base text-slate-900 truncate">
              {businessInfo.name} · Gestione
            </span>
            <span className="hidden lg:inline text-sm font-medium text-slate-500 truncate">
              Area riservata · {adminSession.email}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isSupabaseConfigured && (
              <span className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                Anteprima locale
              </span>
            )}
            <Link
              to="/"
              className="lg:hidden min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
            >
              Sito
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {loadError && (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800 flex items-center justify-between gap-3"
            >
              <span>Dati non aggiornati: {loadError}</span>
              <button type="button" onClick={reloadAdminData} className="font-semibold underline">
                Riprova
              </button>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigazione mobile gestione"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_BOTTOM_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                    isActive ? 'text-teal-800' : 'text-slate-500'
                  }`
                }
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-slate-600"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
            <span>Altro</span>
          </button>
        </div>
      </nav>

      {/* Mobile "Altro" Sheet */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl p-5 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="font-display font-bold text-base text-slate-900">
                Altre sezioni
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Chiudi menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <Link
              to="/admin/servizi-orari"
              onClick={() => setMoreOpen(false)}
              className="min-h-[48px] flex items-center gap-3 px-4 rounded-xl text-slate-800 font-semibold hover:bg-slate-50"
            >
              <Clock className="w-5 h-5 text-teal-700" />
              Servizi e orari
            </Link>
            <Link
              to="/admin/galleria"
              onClick={() => setMoreOpen(false)}
              className="min-h-[48px] flex items-center gap-3 px-4 rounded-xl text-slate-800 font-semibold hover:bg-slate-50"
            >
              <ImageIcon className="w-5 h-5 text-teal-700" />
              Galleria
            </Link>
            <Link
              to="/admin/impostazioni"
              onClick={() => setMoreOpen(false)}
              className="min-h-[48px] flex items-center gap-3 px-4 rounded-xl text-slate-800 font-semibold hover:bg-slate-50"
            >
              <Settings className="w-5 h-5 text-teal-700" />
              Impostazioni
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full min-h-[48px] flex items-center gap-3 px-4 rounded-xl text-rose-700 font-semibold hover:bg-rose-50"
            >
              <LogOut className="w-5 h-5" />
              Esci
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { adminSession } = useApp();

  if (adminSession.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7F8] text-slate-600 text-sm">
        Verifica accesso in corso...
      </div>
    );
  }

  if (!adminSession.authenticated || !adminSession.isAdmin) {
    return <Navigate to="/area-riservata" replace />;
  }

  return (
    <AdminDataProvider>
      <AdminShell>{children}</AdminShell>
    </AdminDataProvider>
  );
}
