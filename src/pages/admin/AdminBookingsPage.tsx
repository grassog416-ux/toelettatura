import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  MessageCircle,
  Phone,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAdminData } from '../../context/AdminDataContext';
import {
  createAdminAppointment,
  updateAdminAppointment,
  upsertAdminCustomerWithPets,
} from '../../lib/api';
import { COMMON_BREEDS_IT, DOG_SIZES } from '../../lib/constants';
import {
  addDaysISO,
  APPOINTMENT_STATUS_LABELS,
  buildTelHref,
  buildWhatsAppHref,
  formatCurrencyIT,
  formatDateIT,
  formatTimeIT,
  getRomeTodayISO,
  romeDateTimeToISO,
  showError,
} from '../../lib/formatters';
import {
  AppointmentDetailed,
  AppointmentStatus,
  PaymentMethod,
} from '../../types';

type ViewMode = 'day' | 'week' | 'list';

export function AdminBookingsPage() {
  const { services } = useApp();
  const { appointments, customers, reloadAdminData } = useAdminData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedDate, setSelectedDate] = useState(getRomeTodayISO());
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [activeAppt, setActiveAppt] = useState<AppointmentDetailed | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [amountPaid, setAmountPaid] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('contanti');
  const [savingDetail, setSavingDetail] = useState(false);

  // Manual new booking modal
  const [newOpen, setNewOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [pickedCustomerId, setPickedCustomerId] = useState<string>('');
  const [pickedPetId, setPickedPetId] = useState<string>('');
  const [createNewCust, setCreateNewCust] = useState(false);
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newOwnerPhone, setNewOwnerPhone] = useState('');
  const [newPetName, setNewPetName] = useState('');
  const [newPetSpecies, setNewPetSpecies] = useState('cane');
  const [newPetBreed, setNewPetBreed] = useState('');
  const [newPetSize, setNewPetSize] = useState('Media');
  const [manualDate, setManualDate] = useState(getRomeTodayISO());
  const [manualTime, setManualTime] = useState('09:30');
  const [manualServiceIds, setManualServiceIds] = useState<string[]>([]);
  const [manualNotes, setManualNotes] = useState('');
  const [manualError, setManualError] = useState('');
  const [manualSaving, setManualSaving] = useState(false);

  useEffect(() => {
    const statusParam = searchParams.get('status');
    if (statusParam) setStatusFilter(statusParam);
    if (searchParams.get('new') === '1') {
      setNewOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
    const openId = searchParams.get('open');
    if (openId) {
      const found = appointments.find((a) => a.id === openId);
      if (found) {
        openDetail(found);
        // Consume the parameter, otherwise the dialog reopens at every data reload
        searchParams.delete('open');
        setSearchParams(searchParams, { replace: true });
      }
    }
  }, [searchParams, appointments]);

  const openDetail = (appt: AppointmentDetailed) => {
    setActiveAppt(appt);
    const localDate = new Date(appt.start_at).toLocaleDateString('en-CA', {
      timeZone: 'Europe/Rome',
    });
    const localTime = formatTimeIT(appt.start_at);
    setEditDate(localDate);
    setEditTime(localTime);
    setEditNotes(appt.notes || '');
    setCompleteModalOpen(false);
    const defaultPrice = appt.amount_paid ?? appt.pet?.usual_price ?? '';
    setAmountPaid(defaultPrice === '' || defaultPrice === null ? '' : String(defaultPrice));
    setPaymentMethod(appt.payment_method || 'contanti');
  };

  const filteredAppointments = useMemo(() => {
    const weekEnd = addDaysISO(selectedDate, 6);
    return appointments
      .filter((a) => {
        if (statusFilter !== 'all' && a.status !== statusFilter) return false;
        const d = new Date(a.start_at).toLocaleDateString('en-CA', { timeZone: 'Europe/Rome' });
        if (viewMode === 'day') return d === selectedDate;
        if (viewMode === 'week') return d >= selectedDate && d <= weekEnd;
        return true;
      })
      .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime());
  }, [appointments, statusFilter, viewMode, selectedDate]);

  const handleStatusChange = async (appt: AppointmentDetailed, status: AppointmentStatus) => {
    if (status === 'completed') {
      setCompleteModalOpen(true);
      return;
    }
    setSavingDetail(true);
    try {
      await updateAdminAppointment(appt.id, { status });
      await reloadAdminData();
      setActiveAppt((prev) => (prev ? { ...prev, status } : null));
    } catch (err) {
      showError(err);
    } finally {
      setSavingDetail(false);
    }
  };

  const handleCompleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAppt) return;
    setSavingDetail(true);
    try {
      const parsedAmount = amountPaid.trim() === '' ? null : Number(amountPaid.replace(',', '.'));
      await updateAdminAppointment(activeAppt.id, {
        status: 'completed',
        amount_paid: Number.isNaN(parsedAmount) ? null : parsedAmount,
        payment_method: paymentMethod,
      });
      await reloadAdminData();
      setCompleteModalOpen(false);
      setActiveAppt(null);
    } catch (err) {
      showError(err);
    } finally {
      setSavingDetail(false);
    }
  };

  const handleSaveDateTimeNotes = async () => {
    if (!activeAppt || !editDate || !editTime) return;
    setSavingDetail(true);
    try {
      const durationMs =
        new Date(activeAppt.end_at).getTime() - new Date(activeAppt.start_at).getTime();
      const newStart = romeDateTimeToISO(editDate, editTime);
      const newEnd = new Date(new Date(newStart).getTime() + durationMs);
      await updateAdminAppointment(activeAppt.id, {
        start_at: newStart,
        end_at: newEnd.toISOString(),
        notes: editNotes,
      });
      await reloadAdminData();
      setActiveAppt(null);
    } catch (err) {
      showError(err);
    } finally {
      setSavingDetail(false);
    }
  };

  const matchingCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers.slice(0, 8);
    return customers.filter(
      (c) =>
        c.owner_name.toLowerCase().includes(q) ||
        c.phone.replace(/\s/g, '').includes(q.replace(/\s/g, '')) ||
        c.pets.some((p) => p.name.toLowerCase().includes(q))
    );
  }, [customers, customerSearch]);

  const pickedCustomer = customers.find((c) => c.id === pickedCustomerId) || null;

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError('');
    setManualSaving(true);
    try {
      let customerId = pickedCustomerId;
      let petId: string | null = pickedPetId || null;

      if (createNewCust) {
        if (!newOwnerName.trim() || !newOwnerPhone.trim()) {
          throw new Error('Inserisci nome e telefono del cliente.');
        }
        const created = await upsertAdminCustomerWithPets(
          { owner_name: newOwnerName, phone: newOwnerPhone },
          [
            {
              name: newPetName || 'Amico a 4 zampe',
              species: newPetSpecies,
              breed: newPetBreed,
              size: newPetSize,
            },
          ]
        );
        customerId = created.id;
        // Never reuse the pet selected earlier for another customer
        petId = created.petIds[0] || null;
        // If saving the appointment fails, a retry must reuse this customer
        setPickedCustomerId(customerId);
        setPickedPetId(petId || '');
        setCreateNewCust(false);
        await reloadAdminData();
      }

      if (!customerId) {
        throw new Error('Seleziona un cliente esistente o creane uno nuovo.');
      }

      const selectedServices = services.filter((s) => manualServiceIds.includes(s.id));
      const totalMins = Math.max(
        30,
        selectedServices.reduce((sum, s) => sum + s.duration_minutes, 0)
      );
      const startIso = romeDateTimeToISO(manualDate, manualTime);
      const end = new Date(new Date(startIso).getTime() + totalMins * 60000);

      await createAdminAppointment({
        customer_id: customerId,
        pet_id: petId,
        start_at: startIso,
        end_at: end.toISOString(),
        status: 'confirmed',
        notes: manualNotes,
        service_ids: manualServiceIds,
      });

      await reloadAdminData();
      setNewOpen(false);
      setManualNotes('');
      setManualServiceIds([]);
      setCustomerSearch('');
      setPickedCustomerId('');
      setPickedPetId('');
      setNewOwnerName('');
      setNewOwnerPhone('');
      setNewPetName('');
      setNewPetBreed('');
      setNewPetSpecies('cane');
      setNewPetSize('Media');
    } catch (err) {
      setManualError(err instanceof Error ? err.message : 'Errore creazione appuntamento');
    } finally {
      setManualSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Prenotazioni</h1>
          <p className="text-sm text-slate-600">
            Conferma, modifica e registra gli incassi degli appuntamenti.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewOpen(true)}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold text-sm whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Nuova prenotazione
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {[
              { id: 'day', label: 'Giorno' },
              { id: 'week', label: 'Settimana' },
              { id: 'list', label: 'Tutti' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id as ViewMode)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  viewMode === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {viewMode !== 'list' && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-sm tabular-nums"
            />
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {[
            { id: 'all', label: 'Tutti' },
            { id: 'pending', label: 'In attesa' },
            { id: 'confirmed', label: 'Confermati' },
            { id: 'completed', label: 'Completati' },
            { id: 'cancelled', label: 'Annullati' },
            { id: 'no_show', label: 'Non presentati' },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors ${
                statusFilter === st.id
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Appointments List */}
      {filteredAppointments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-600">
          Nessun appuntamento trovato con i filtri selezionati.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAppointments.map((appt) => {
            const st = APPOINTMENT_STATUS_LABELS[appt.status];
            return (
              <button
                key={appt.id}
                type="button"
                onClick={() => openDetail(appt)}
                className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 hover:border-teal-400 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  <div className="bg-slate-100 rounded-xl px-3 py-2 text-center shrink-0">
                    <div className="text-xs text-slate-500 tabular-nums">
                      {formatDateIT(appt.start_at)}
                    </div>
                    <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                      {formatTimeIT(appt.start_at)}
                    </div>
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="font-bold text-slate-900 text-base truncate">
                      {appt.pet?.name || 'Animale'}{' '}
                      {appt.pet?.breed ? `(${appt.pet.breed})` : ''} ·{' '}
                      {appt.customer?.owner_name || 'Cliente'}
                    </div>
                    <div className="text-xs text-slate-600 truncate">
                      {appt.services.map((s) => s.name).join(', ') || 'Servizio personalizzato'}
                      {appt.customer?.phone ? ` · ${appt.customer.phone}` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  {appt.amount_paid !== null && (
                    <span className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                      {formatCurrencyIT(appt.amount_paid)}
                    </span>
                  )}
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-lg border ${st.className}`}
                  >
                    {st.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {activeAppt && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActiveAppt(null)}
        >
          <div
            className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  {activeAppt.pet?.name || 'Animale'} · {activeAppt.customer?.owner_name}
                </h2>
                <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                  {formatDateIT(activeAppt.start_at)} alle {formatTimeIT(activeAppt.start_at)} ·{' '}
                  {APPOINTMENT_STATUS_LABELS[activeAppt.status].label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveAppt(null)}
                aria-label="Chiudi dettaglio"
                className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Direct Call / WhatsApp */}
            {activeAppt.customer?.phone && (
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={buildTelHref(activeAppt.customer.phone)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 text-white text-sm font-semibold"
                >
                  <Phone className="w-4 h-4" />
                  Chiama
                </a>
                <a
                  href={buildWhatsAppHref(
                    activeAppt.customer.phone,
                    `Ciao ${activeAppt.customer.owner_name}, ti scriviamo da Animal World Catania per il tuo appuntamento del ${formatDateIT(activeAppt.start_at)} alle ${formatTimeIT(activeAppt.start_at)}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 text-white text-sm font-semibold"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </a>
              </div>
            )}

            {/* Info Summary */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 text-sm space-y-1.5">
              <div>
                <strong>Servizi:</strong>{' '}
                {activeAppt.services.map((s) => s.name).join(', ') || 'Nessuno specificato'}
              </div>
              <div>
                <strong>Animale:</strong> {activeAppt.pet?.species || 'cane'}{' '}
                {activeAppt.pet?.breed ? `· ${activeAppt.pet.breed}` : ''}{' '}
                {activeAppt.pet?.size ? `· Taglia ${activeAppt.pet.size}` : ''}
              </div>
              {activeAppt.amount_paid !== null && (
                <div>
                  <strong>Incassato:</strong> {formatCurrencyIT(activeAppt.amount_paid)} (
                  {activeAppt.payment_method})
                </div>
              )}
            </div>

            {/* Status Action Buttons */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-600">Cambia stato</div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={savingDetail}
                  onClick={() => handleStatusChange(activeAppt, 'confirmed')}
                  className="min-h-[46px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm"
                >
                  Conferma
                </button>
                <button
                  type="button"
                  disabled={savingDetail}
                  onClick={() => handleStatusChange(activeAppt, 'completed')}
                  className="min-h-[46px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm"
                >
                  Completato
                </button>
                <button
                  type="button"
                  disabled={savingDetail}
                  onClick={() => handleStatusChange(activeAppt, 'cancelled')}
                  className="min-h-[46px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  disabled={savingDetail}
                  onClick={() => handleStatusChange(activeAppt, 'no_show')}
                  className="min-h-[46px] rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-semibold text-sm"
                >
                  Non presentato
                </button>
              </div>
            </div>

            {/* Complete Payment Prompt */}
            {completeModalOpen && (
              <form
                onSubmit={handleCompleteSubmit}
                className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-4"
              >
                <h3 className="font-display font-bold text-slate-900 text-base">
                  Registra pagamento appuntamento
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Importo pagato (€)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      required
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value)}
                      placeholder="Es. 35.00"
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Metodo di pagamento
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                    >
                      <option value="contanti">Contanti</option>
                      <option value="carta">Carta</option>
                      <option value="altro">Altro</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingDetail}
                  className="w-full min-h-[46px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm"
                >
                  Salva e segna come Completato
                </button>
              </form>
            )}

            {/* Edit Date/Time & Notes */}
            <div className="pt-3 border-t border-slate-200 space-y-3">
              <div className="text-xs font-semibold text-slate-600">Modifica data, orario o note</div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
                <input
                  type="time"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>
              <textarea
                rows={2}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Note interne..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                disabled={savingDetail}
                onClick={handleSaveDateTimeNotes}
                className="w-full min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm"
              >
                Salva modifiche orario e note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Booking Modal */}
      {newOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setNewOpen(false)}
        >
          <form
            onSubmit={handleCreateManual}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                Nuova prenotazione manuale
              </h2>
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCreateNewCust(false)}
                className={`flex-1 min-h-[42px] rounded-xl border text-xs font-semibold ${
                  !createNewCust
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                Cliente esistente
              </button>
              <button
                type="button"
                onClick={() => setCreateNewCust(true)}
                className={`flex-1 min-h-[42px] rounded-xl border text-xs font-semibold ${
                  createNewCust
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                Nuovo cliente
              </button>
            </div>

            {!createNewCust ? (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Cerca per nome o telefono..."
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-9 pr-3 text-sm"
                  />
                </div>
                <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {matchingCustomers.length === 0 ? (
                    <div className="p-3 text-xs text-slate-500 text-center">
                      Nessun cliente trovato. Passa a "Nuovo cliente".
                    </div>
                  ) : (
                    matchingCustomers.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setPickedCustomerId(c.id);
                          setPickedPetId(c.pets[0]?.id || '');
                        }}
                        className={`w-full text-left px-3 py-2.5 text-sm flex items-center justify-between ${
                          pickedCustomerId === c.id ? 'bg-teal-50 text-teal-900 font-semibold' : ''
                        }`}
                      >
                        <span>
                          {c.owner_name} ({c.phone})
                        </span>
                        {pickedCustomerId === c.id && <Check className="w-4 h-4 text-teal-700" />}
                      </button>
                    ))
                  )}
                </div>
                {pickedCustomer && pickedCustomer.pets.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Seleziona animale
                    </label>
                    <select
                      value={pickedPetId}
                      onChange={(e) => setPickedPetId(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                    >
                      {pickedCustomer.pets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.breed || p.species})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Nome proprietario *"
                  value={newOwnerName}
                  onChange={(e) => setNewOwnerName(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="tel"
                  placeholder="Telefono *"
                  value={newOwnerPhone}
                  onChange={(e) => setNewOwnerPhone(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Nome animale"
                  value={newPetName}
                  onChange={(e) => setNewPetName(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  list="manual-breeds"
                  placeholder="Razza (es. Barboncino)"
                  value={newPetBreed}
                  onChange={(e) => setNewPetBreed(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                />
                <datalist id="manual-breeds">
                  {COMMON_BREEDS_IT.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
                <select
                  value={newPetSpecies}
                  onChange={(e) => setNewPetSpecies(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                >
                  <option value="cane">Cane</option>
                  <option value="gatto">Gatto</option>
                  <option value="altro">Altro</option>
                </select>
                {newPetSpecies === 'cane' && (
                  <select
                    value={newPetSize}
                    onChange={(e) => setNewPetSize(e.target.value)}
                    className="min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  >
                    {DOG_SIZES.map((sz) => (
                      <option key={sz} value={sz}>
                        Taglia {sz}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Data</label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    required
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-9 pr-3 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Orario</label>
                <input
                  type="time"
                  required
                  value={manualTime}
                  onChange={(e) => setManualTime(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-600 mb-1.5">Servizi</div>
              <div className="flex flex-wrap gap-2">
                {services.map((srv) => {
                  const active = manualServiceIds.includes(srv.id);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() =>
                        setManualServiceIds((prev) =>
                          prev.includes(srv.id)
                            ? prev.filter((x) => x !== srv.id)
                            : [...prev, srv.id]
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                        active
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      {srv.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={2}
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              placeholder="Note..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />

            {manualError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
                {manualError}
              </div>
            )}

            <button
              type="submit"
              disabled={manualSaving}
              className="w-full min-h-[48px] rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold text-sm"
            >
              {manualSaving ? 'Salvataggio...' : 'Salva prenotazione'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
