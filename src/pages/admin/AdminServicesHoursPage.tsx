import { useEffect, useState } from 'react';
import { CalendarOff, Plus, Save, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  addAdminClosedDay,
  deleteAdminClosedDay,
  deleteAdminService,
  replaceAdminBusinessHours,
  upsertAdminService,
} from '../../lib/api';
import {
  formatCurrencyIT,
  formatDateIT,
  formatDurationIT,
  formatShortTime,
  showError,
  WEEKDAY_NAMES_IT,
  WEEKDAY_ORDER,
} from '../../lib/formatters';
import { Service } from '../../types';

interface EditableRange {
  weekday: number;
  open_time: string;
  close_time: string;
}

export function AdminServicesHoursPage() {
  const { allServices, businessHours, closedDays, refreshPublicData } = useApp();

  // Services modal state
  const [srvModalOpen, setSrvModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [srvName, setSrvName] = useState('');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvDuration, setSrvDuration] = useState('60');
  const [srvPrice, setSrvPrice] = useState('');
  const [srvPosition, setSrvPosition] = useState('1');
  const [srvActive, setSrvActive] = useState(true);
  const [srvSaving, setSrvSaving] = useState(false);

  // Weekly Hours State
  const [ranges, setRanges] = useState<EditableRange[]>([]);
  const [hoursSaving, setHoursSaving] = useState(false);
  const [hoursSavedMsg, setHoursSavedMsg] = useState('');

  // Closed Day State
  const [closedDate, setClosedDate] = useState('');
  const [closedReason, setClosedReason] = useState('');
  const [closedError, setClosedError] = useState('');

  // Compared by content: reloading other data must not discard unsaved hour edits
  const hoursKey = JSON.stringify(businessHours);
  useEffect(() => {
    setRanges(
      businessHours.map((h) => ({
        weekday: h.weekday,
        open_time: formatShortTime(h.open_time),
        close_time: formatShortTime(h.close_time),
      }))
    );
  }, [hoursKey]);

  const openNewService = () => {
    setEditingService(null);
    setSrvName('');
    setSrvDesc('');
    setSrvDuration('60');
    setSrvPrice('');
    setSrvPosition(String(allServices.length + 1));
    setSrvActive(true);
    setSrvModalOpen(true);
  };

  const openEditService = (srv: Service) => {
    setEditingService(srv);
    setSrvName(srv.name);
    setSrvDesc(srv.description || '');
    setSrvDuration(String(srv.duration_minutes));
    setSrvPrice(srv.price_from !== null ? String(srv.price_from) : '');
    setSrvPosition(String(srv.position));
    setSrvActive(srv.active);
    setSrvModalOpen(true);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    setSrvSaving(true);
    try {
      await upsertAdminService({
        id: editingService?.id,
        name: srvName,
        description: srvDesc,
        duration_minutes: Number(srvDuration || 60),
        price_from: srvPrice.trim() === '' ? null : Number(srvPrice.replace(',', '.')),
        position: Number(srvPosition || 1),
        active: srvActive,
      });
      await refreshPublicData();
      setSrvModalOpen(false);
    } catch (err) {
      showError(err);
    } finally {
      setSrvSaving(false);
    }
  };

  const handleDeleteService = async (id: string) => {
    try {
      await deleteAdminService(id);
      await refreshPublicData();
    } catch (err) {
      showError(err);
    }
  };

  const addRangeForDay = (weekday: number) => {
    setRanges((prev) => [...prev, { weekday, open_time: '09:00', close_time: '13:00' }]);
  };

  const removeRangeAt = (idx: number) => {
    setRanges((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateRangeAt = (idx: number, field: 'open_time' | 'close_time', val: string) => {
    setRanges((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const handleSaveHours = async () => {
    setHoursSavedMsg('');
    const invalid = ranges.find(
      (r, i) =>
        !r.open_time ||
        !r.close_time ||
        r.close_time <= r.open_time ||
        ranges.some(
          (o, j) =>
            i !== j &&
            o.weekday === r.weekday &&
            o.open_time < r.close_time &&
            o.close_time > r.open_time
        )
    );
    if (invalid) {
      showError(
        new Error(
          `Controlla le fasce di ${WEEKDAY_NAMES_IT[invalid.weekday]}: la chiusura deve seguire l’apertura e le fasce non possono sovrapporsi.`
        )
      );
      return;
    }
    setHoursSaving(true);
    try {
      const payload = [...ranges]
        .sort((a, b) => a.weekday - b.weekday || a.open_time.localeCompare(b.open_time))
        .map((r, idx) => ({
          weekday: r.weekday,
          open_time: r.open_time,
          close_time: r.close_time,
          position: idx,
        }));
      await replaceAdminBusinessHours(payload);
      await refreshPublicData();
      setHoursSavedMsg('Orari aggiornati correttamente.');
    } catch (err) {
      showError(err);
    } finally {
      setHoursSaving(false);
    }
  };

  const handleAddClosedDay = async (e: React.FormEvent) => {
    e.preventDefault();
    setClosedError('');
    if (!closedDate) return;
    try {
      await addAdminClosedDay(closedDate, closedReason);
      await refreshPublicData();
      setClosedDate('');
      setClosedReason('');
    } catch (err) {
      setClosedError(err instanceof Error ? err.message : 'Errore inserimento giorno chiuso.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">Servizi e orari</h1>
        <p className="text-sm text-slate-600">
          Le modifiche si riflettono subito sul sito e sul calendario prenotazioni online.
        </p>
      </div>

      {/* 1. Services CRUD */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Servizi di toelettatura</h2>
          <button
            type="button"
            onClick={openNewService}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Nuovo servizio
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {allServices.map((srv) => (
            <div
              key={srv.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                  <span>{srv.name}</span>
                  {!srv.active && (
                    <span className="text-xs text-slate-500 font-normal">(Disattivato)</span>
                  )}
                </div>
                <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                  {formatDurationIT(srv.duration_minutes)} ·{' '}
                  {srv.price_from !== null
                    ? `Da ${formatCurrencyIT(srv.price_from)}`
                    : 'Prezzo su richiesta'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditService(srv)}
                  className="min-h-[40px] px-3.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Modifica
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteService(srv.id)}
                  aria-label={`Elimina ${srv.name}`}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Weekly Business Hours */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Orari di apertura settimanali
            </h2>
            <p className="text-xs text-slate-500">
              Puoi inserire più fasce orarie per ogni giorno (es. mattina e pomeriggio).
            </p>
          </div>
          <button
            type="button"
            disabled={hoursSaving}
            onClick={handleSaveHours}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
          >
            <Save className="w-4 h-4" />
            {hoursSaving ? 'Salvataggio...' : 'Salva orari'}
          </button>
        </div>

        {hoursSavedMsg && (
          <div className="rounded-xl bg-teal-50 border border-teal-200 p-3 text-sm text-teal-900">
            {hoursSavedMsg}
          </div>
        )}

        <div className="space-y-3">
          {WEEKDAY_ORDER.map((wd) => {
            const dayRanges = ranges
              .map((r, idx) => ({ ...r, idx }))
              .filter((r) => r.weekday === wd);
            return (
              <div
                key={wd}
                className="rounded-xl border border-slate-200 bg-[#FAFBFB] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="font-semibold text-sm text-slate-900 w-32">
                  {WEEKDAY_NAMES_IT[wd]}
                </div>
                <div className="flex-1 space-y-2">
                  {dayRanges.length === 0 ? (
                    <span className="text-xs text-slate-500">Chiuso</span>
                  ) : (
                    dayRanges.map((r) => (
                      <div key={r.idx} className="flex items-center gap-2">
                        <input
                          type="time"
                          value={r.open_time}
                          onChange={(e) => updateRangeAt(r.idx, 'open_time', e.target.value)}
                          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-sm tabular-nums"
                        />
                        <span className="text-slate-500">–</span>
                        <input
                          type="time"
                          value={r.close_time}
                          onChange={(e) => updateRangeAt(r.idx, 'close_time', e.target.value)}
                          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-sm tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => removeRangeAt(r.idx)}
                          aria-label="Rimuovi fascia oraria"
                          className="min-h-[40px] min-w-[40px] rounded-lg text-rose-700 hover:bg-rose-50 flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => addRangeForDay(wd)}
                  className="min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start md:self-center"
                >
                  + Aggiungi fascia
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Closed Days */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <CalendarOff className="w-5 h-5 text-teal-700" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            Giorni di chiusura straordinaria (ferie, festività)
          </h2>
        </div>

        <form onSubmit={handleAddClosedDay} className="flex flex-col sm:flex-row gap-3">
          <input
            type="date"
            required
            value={closedDate}
            onChange={(e) => setClosedDate(e.target.value)}
            className="min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
          />
          <input
            type="text"
            value={closedReason}
            onChange={(e) => setClosedReason(e.target.value)}
            placeholder="Motivo (facoltativo, es. Ferragosto)"
            className="flex-1 min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold whitespace-nowrap"
          >
            Aggiungi chiusura
          </button>
        </form>

        {closedError && (
          <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
            {closedError}
          </div>
        )}

        {closedDays.length === 0 ? (
          <p className="text-xs text-slate-500">Nessun giorno di chiusura straordinaria inserito.</p>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {closedDays.map((cd) => (
              <div key={cd.id} className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                <div>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatDateIT(cd.date)}
                  </span>
                  {cd.reason && <span className="text-slate-600"> · {cd.reason}</span>}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await deleteAdminClosedDay(cd.id);
                      await refreshPublicData();
                    } catch (err) {
                      showError(err);
                    }
                  }}
                  aria-label="Rimuovi giorno chiuso"
                  className="min-h-[38px] min-w-[38px] rounded-lg text-rose-700 hover:bg-rose-50 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Service Edit Modal */}
      {srvModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSrvModalOpen(false)}
        >
          <form
            onSubmit={handleSaveService}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-extrabold text-slate-900">
                {editingService ? 'Modifica servizio' : 'Nuovo servizio'}
              </h3>
              <button
                type="button"
                onClick={() => setSrvModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome servizio *
              </label>
              <input
                type="text"
                required
                value={srvName}
                onChange={(e) => setSrvName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Descrizione</label>
              <textarea
                rows={3}
                value={srvDesc}
                onChange={(e) => setSrvDesc(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Durata (min)
                </label>
                <input
                  type="number"
                  min="15"
                  step="15"
                  required
                  value={srvDuration}
                  onChange={(e) => setSrvDuration(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Prezzo da (€)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={srvPrice}
                  onChange={(e) => setSrvPrice(e.target.value)}
                  placeholder="Su richiesta"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ordine</label>
                <input
                  type="number"
                  min="1"
                  value={srvPosition}
                  onChange={(e) => setSrvPosition(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={srvActive}
                onChange={(e) => setSrvActive(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-teal-700"
              />
              Servizio attivo e prenotabile online
            </label>

            <button
              type="submit"
              disabled={srvSaving}
              className="w-full min-h-[48px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm"
            >
              {srvSaving ? 'Salvataggio...' : 'Salva servizio'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
