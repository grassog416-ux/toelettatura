import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarPlus,
  Mail,
  Minus,
  PackagePlus,
  Plus,
  UserPlus,
} from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { addAdminStockMovement, markAdminMessageRead } from '../../lib/api';
import {
  addDaysISO,
  APPOINTMENT_STATUS_LABELS,
  formatCurrencyIT,
  formatDateIT,
  formatTimeIT,
  getRomeTodayISO,
  showError,
} from '../../lib/formatters';

export function AdminDashboardPage() {
  const {
    appointments,
    pendingCount,
    lowStockProducts,
    contactMessages,
    loading,
    reloadAdminData,
  } = useAdminData();
  const [busyProductId, setBusyProductId] = useState<string | null>(null);

  const todayISO = getRomeTodayISO();
  // 7 days including today
  const weekEndISO = addDaysISO(todayISO, 6);
  const currentMonthPrefix = todayISO.slice(0, 7);

  const todayAppointments = useMemo(() => {
    return appointments
      .filter((a) => {
        const d = new Date(a.start_at).toLocaleDateString('en-CA', { timeZone: 'Europe/Rome' });
        return d === todayISO && a.status !== 'cancelled';
      })
      .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime());
  }, [appointments, todayISO]);

  const weekCount = useMemo(() => {
    return appointments.filter((a) => {
      const d = new Date(a.start_at).toLocaleDateString('en-CA', { timeZone: 'Europe/Rome' });
      return d >= todayISO && d <= weekEndISO && a.status !== 'cancelled';
    }).length;
  }, [appointments, todayISO, weekEndISO]);

  const monthlyRevenue = useMemo(() => {
    return appointments
      .filter((a) => {
        const d = new Date(a.start_at).toLocaleDateString('en-CA', { timeZone: 'Europe/Rome' });
        return a.status === 'completed' && d.startsWith(currentMonthPrefix);
      })
      .reduce((sum, a) => sum + (Number(a.amount_paid) || 0), 0);
  }, [appointments, currentMonthPrefix]);

  const unreadMessages = contactMessages.filter((m) => !m.read);

  const handleQuickStock = async (productId: string, type: 'in' | 'out') => {
    setBusyProductId(productId);
    try {
      await addAdminStockMovement(productId, type, 1, 'Modifica rapida da dashboard');
      await reloadAdminData();
    } catch (err) {
      showError(err);
    } finally {
      setBusyProductId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-600">Panoramica di oggi · {formatDateIT(todayISO)}</p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/prenotazioni?new=1"
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold whitespace-nowrap"
          >
            <CalendarPlus className="w-4 h-4" aria-hidden="true" />
            Nuova prenotazione
          </Link>
          <Link
            to="/admin/clienti?new=1"
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            Nuovo cliente
          </Link>
          <Link
            to="/admin/inventario?new=1"
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold whitespace-nowrap"
          >
            <PackagePlus className="w-4 h-4" aria-hidden="true" />
            Aggiungi prodotto
          </Link>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <Link
          to="/admin/prenotazioni?status=pending"
          className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-amber-400 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500 mb-1">Da confermare</div>
          <div className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {loading ? '—' : pendingCount}
          </div>
        </Link>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 mb-1">Appuntamenti oggi</div>
          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : todayAppointments.length}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 mb-1">Prossimi 7 giorni</div>
          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : weekCount}
          </div>
        </div>

        <Link
          to="/admin/inventario?low=1"
          className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-rose-400 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500 mb-1">Prodotti sotto scorta</div>
          <div
            className={`font-mono text-2xl font-bold tabular-nums ${
              lowStockProducts.length > 0 ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {loading ? '—' : lowStockProducts.length}
          </div>
        </Link>

        <div className="col-span-2 lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 mb-1">Incassi del mese</div>
          <div className="font-mono text-xl sm:text-2xl font-bold text-teal-800 tabular-nums">
            {loading ? '—' : formatCurrencyIT(monthlyRevenue)}
          </div>
        </div>
      </div>

      {/* Main Split: Today Appointments + Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Appointments */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Appuntamenti di oggi
            </h2>
            <Link to="/admin/prenotazioni" className="text-sm font-semibold text-teal-800 hover:underline">
              Vedi agenda
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : todayAppointments.length === 0 ? (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-6 text-center text-sm text-slate-600">
              Nessun appuntamento fissato per oggi.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {todayAppointments.map((appt) => {
                const statusInfo = APPOINTMENT_STATUS_LABELS[appt.status];
                return (
                  <Link
                    key={appt.id}
                    to={`/admin/prenotazioni?open=${appt.id}`}
                    className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono text-sm font-bold text-slate-900 tabular-nums bg-slate-100 px-2.5 py-1.5 rounded-lg shrink-0">
                        {formatTimeIT(appt.start_at)}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 text-sm truncate">
                          {appt.pet?.name || 'Animale'} · {appt.customer?.owner_name || 'Cliente'}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {appt.services.map((s) => s.name).join(', ') || 'Servizio toelettatura'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-lg border whitespace-nowrap shrink-0 ${statusInfo.className}`}
                    >
                      {statusInfo.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Low Stock Products */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Prodotti sotto scorta
            </h2>
            <Link to="/admin/inventario" className="text-sm font-semibold text-teal-800 hover:underline">
              Inventario
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-6 text-center text-sm text-slate-600">
              Tutti i prodotti sono sopra la soglia minima.
            </div>
          ) : (
            <div className="space-y-2.5">
              {lowStockProducts.slice(0, 6).map((prod) => (
                <div
                  key={prod.id}
                  className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-semibold text-sm text-slate-900 truncate">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                      <span className="truncate">{prod.name}</span>
                    </div>
                    <div className="text-xs text-slate-600 tabular-nums mt-0.5">
                      Giacenza: <strong>{prod.quantity}</strong> {prod.unit} (min. {prod.min_quantity})
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busyProductId === prod.id}
                      onClick={() => handleQuickStock(prod.id, 'out')}
                      aria-label={`Scarica 1 ${prod.name}`}
                      className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 flex items-center justify-center"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busyProductId === prod.id}
                      onClick={() => handleQuickStock(prod.id, 'in')}
                      aria-label={`Carica 1 ${prod.name}`}
                      className="min-h-[40px] min-w-[40px] rounded-lg bg-teal-700 hover:bg-teal-800 text-white flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Contact Messages */}
      {unreadMessages.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Mail className="w-5 h-5 text-teal-700" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Nuovi messaggi dal sito ({unreadMessages.length})
            </h2>
          </div>
          <div className="space-y-3">
            {unreadMessages.map((msg) => (
              <div
                key={msg.id}
                className="rounded-xl border border-slate-200 bg-[#FAFBFB] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="font-semibold text-sm text-slate-900">
                    {msg.name} · <span className="tabular-nums text-teal-800">{msg.phone}</span>
                  </div>
                  <p className="text-sm text-slate-700">{msg.message}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await markAdminMessageRead(msg.id, true);
                      await reloadAdminData();
                    } catch (err) {
                      showError(err);
                    }
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
                >
                  Segna come letto
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
