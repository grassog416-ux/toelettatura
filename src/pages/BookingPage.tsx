import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Phone,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchAvailableSlots, submitPublicBooking } from '../lib/api';
import { COMMON_BREEDS_IT, DOG_SIZES } from '../lib/constants';
import {
  addDaysISO,
  buildTelHref,
  downloadICSFile,
  formatCurrencyIT,
  formatDateIT,
  formatDateLongIT,
  formatDurationIT,
  getDateWeekday,
  getRomeTodayISO,
  validateItalianPhone,
} from '../lib/formatters';
import { AvailableSlot } from '../types';

const STEPS = [
  { num: 1, label: 'Servizi' },
  { num: 2, label: 'Animale' },
  { num: 3, label: 'Data e orario' },
  { num: 4, label: 'I tuoi dati' },
];

export function BookingPage() {
  const { services, businessInfo, bookingRules, businessHours, closedDays } = useApp();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);

  // Step 2: Animal info
  const [species, setSpecies] = useState<'cane' | 'gatto' | 'altro'>('cane');
  const [size, setSize] = useState<string>('Media');
  const [breed, setBreed] = useState('');
  const [petName, setPetName] = useState('');
  const [notes, setNotes] = useState('');

  // Step 3: Date & time
  const todayISO = useMemo(() => getRomeTodayISO(), []);
  const minDateISO = useMemo(() => addDaysISO(todayISO, 1), [todayISO]);
  const maxDateISO = useMemo(
    () => addDaysISO(todayISO, bookingRules.max_days_ahead || 60),
    [todayISO, bookingRules.max_days_ahead]
  );

  // Pick first non-Sunday, non-closed date starting from tomorrow
  const defaultOpenDate = useMemo(() => {
    for (let i = 1; i <= 14; i++) {
      const candidate = addDaysISO(todayISO, i);
      const wd = getDateWeekday(candidate);
      const hasHours = businessHours.some((h) => h.weekday === wd);
      const isClosed = closedDays.some((cd) => cd.date === candidate);
      if (hasHours && !isClosed) return candidate;
    }
    return minDateISO;
  }, [todayISO, minDateISO, businessHours, closedDays]);

  // Until the user picks a date, follow the default (hours and closures load asynchronously)
  const [pickedDate, setSelectedDate] = useState<string | null>(null);
  const selectedDate = pickedDate ?? defaultOpenDate;
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);

  // Step 4: Customer contact
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState<{
    id: string;
    date: string;
    slot: AvailableSlot;
  } | null>(null);

  useEffect(() => {
    const preselected = searchParams.get('service');
    if (preselected && services.some((s) => s.id === preselected)) {
      setSelectedServiceIds((prev) => (prev.includes(preselected) ? prev : [preselected]));
    }
  }, [searchParams, services]);

  const chosenServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );

  const totalDuration = useMemo(
    () => chosenServices.reduce((sum, s) => sum + s.duration_minutes, 0),
    [chosenServices]
  );

  // Quick upcoming 10-day strip for easy mobile tapping
  const quickDates = useMemo(() => {
    const list: { iso: string; dayShort: string; dayNum: string; closedReason: string | null }[] = [];
    for (let i = 1; i <= 14; i++) {
      const iso = addDaysISO(todayISO, i);
      if (iso > maxDateISO) break;
      const wd = getDateWeekday(iso);
      const hasHours = businessHours.some((h) => h.weekday === wd);
      const closedEntry = closedDays.find((cd) => cd.date === iso);
      const dt = new Date(`${iso}T12:00:00`);
      const dayShort = new Intl.DateTimeFormat('it-IT', { weekday: 'short' }).format(dt);
      const dayNum = String(dt.getDate());
      const closedReason = !hasHours
        ? 'Chiuso'
        : closedEntry
          ? closedEntry.reason || 'Chiuso'
          : null;
      list.push({ iso, dayShort, dayNum, closedReason });
    }
    return list;
  }, [todayISO, maxDateISO, businessHours, closedDays]);

  const dateClosedInfo = useMemo(() => {
    if (!selectedDate) return null;
    if (selectedDate <= todayISO) return 'Puoi prenotare a partire da domani.';
    if (selectedDate > maxDateISO) {
      return `Puoi prenotare fino a ${bookingRules.max_days_ahead} giorni in anticipo.`;
    }
    const wd = getDateWeekday(selectedDate);
    if (!businessHours.some((h) => h.weekday === wd)) {
      return 'Il salone è chiuso in questo giorno della settimana (domenica chiuso).';
    }
    const closedEntry = closedDays.find((cd) => cd.date === selectedDate);
    if (closedEntry) {
      return closedEntry.reason
        ? `Salone chiuso: ${closedEntry.reason}`
        : 'Il salone è chiuso nella data selezionata.';
    }
    return null;
  }, [selectedDate, todayISO, maxDateISO, bookingRules.max_days_ahead, businessHours, closedDays]);

  useEffect(() => {
    if (step !== 3 || !selectedDate || dateClosedInfo || totalDuration <= 0) {
      setSlots([]);
      setSlotsLoading(false);
      // On step 3 a closed date must also drop the previously chosen time
      if (step === 3) setSelectedSlot(null);
      return;
    }
    let cancelled = false;
    setSlotsLoading(true);
    setSlotsError('');
    setSelectedSlot(null);

    fetchAvailableSlots(selectedDate, totalDuration)
      .then((res) => {
        if (!cancelled) setSlots(res);
      })
      .catch((err) => {
        if (!cancelled) setSlotsError(err instanceof Error ? err.message : 'Errore caricamento orari');
      })
      .finally(() => {
        if (!cancelled) setSlotsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [step, selectedDate, dateClosedInfo, totalDuration]);

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (ownerName.trim().length < 2) {
      setSubmitError('Inserisci il tuo nome e cognome.');
      return;
    }
    const phoneValidation = validateItalianPhone(phone);
    if (!phoneValidation.valid) {
      setSubmitError('Inserisci un numero di telefono italiano valido (fisso o cellulare).');
      return;
    }
    if (!privacyAccepted) {
      setSubmitError('Devi accettare l’informativa sulla privacy per inviare la richiesta.');
      return;
    }
    if (!selectedSlot) {
      setSubmitError('Seleziona un orario disponibile.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitPublicBooking({
        owner_name: ownerName.trim(),
        phone: phoneValidation.normalized,
        email: email.trim(),
        species,
        breed: breed.trim(),
        size: species === 'cane' ? size : '',
        pet_name: petName.trim(),
        notes: notes.trim(),
        date: selectedDate,
        slot_time: selectedSlot.slot_time,
        service_ids: selectedServiceIds,
        honeypot,
      });
      setBookingSuccess({ id: res.id, date: selectedDate, slot: selectedSlot });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Errore durante l’invio della prenotazione. Riprova o chiamaci.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (bookingSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">
            Richiesta inviata!
          </h1>
          <p className="text-base text-slate-600 mb-8 max-w-md mx-auto">
            Ti contatteremo per confermare l’appuntamento.
          </p>

          <div className="bg-[#FAFBFB] rounded-xl border border-slate-200 p-5 text-left space-y-3 text-sm mb-8">
            <div className="flex justify-between gap-4 border-b border-slate-200 pb-2">
              <span className="text-slate-500">Data e ora</span>
              <span className="font-semibold text-slate-900 tabular-nums text-right">
                {formatDateIT(bookingSuccess.date)} alle {bookingSuccess.slot.slot_time}
              </span>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-200 pb-2">
              <span className="text-slate-500">Servizi</span>
              <span className="font-semibold text-slate-900 text-right">
                {chosenServices.map((s) => s.name).join(', ')}
              </span>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-200 pb-2">
              <span className="text-slate-500">Animale</span>
              <span className="font-semibold text-slate-900 text-right">
                {petName || species} {breed ? `(${breed})` : ''}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Telefono del salone</span>
              <a
                href={buildTelHref(businessInfo.phone)}
                className="font-semibold text-teal-800 hover:underline tabular-nums"
              >
                {businessInfo.phone}
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                downloadICSFile({
                  title: `Toelettatura ${petName || species} - Animal World Catania`,
                  description: `Servizi: ${chosenServices.map((s) => s.name).join(', ')}. Stato: in attesa di conferma.`,
                  location: businessInfo.address,
                  startIso: bookingSuccess.slot.start_at,
                  endIso: bookingSuccess.slot.end_at,
                })
              }
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm transition-colors"
            >
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
              Aggiungi al calendario
            </button>
            <a
              href={buildTelHref(businessInfo.phone)}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-sm transition-colors"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              Chiama {businessInfo.phone}
            </a>
          </div>

          <div className="mt-6">
            <Link to="/" className="text-sm font-medium text-teal-800 hover:underline">
              Torna alla home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14 grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-8 lg:gap-12 items-start">
      {/* Side column: title, vertical steps and live summary */}
      <aside className="lg:sticky lg:top-28 space-y-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-teal-950 tracking-tight mb-2">
            Prenota un appuntamento
          </h1>
          <p className="text-sm text-slate-600">
            Completa i 4 passaggi per inviare la tua richiesta di toelettatura.
          </p>
        </div>

        <nav aria-label="Avanzamento prenotazione">
          <ol className="flex lg:flex-col gap-2 lg:gap-5">
            {STEPS.map((s) => {
              const active = step === s.num;
              const done = step > s.num;
              return (
                <li
                  key={s.num}
                  aria-current={active ? 'step' : undefined}
                  className="flex-1 flex flex-col lg:flex-row items-center gap-1.5 lg:gap-3"
                >
                  <span
                    className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-sm font-bold tabular-nums transition-colors ${
                      active
                        ? 'bg-teal-900 text-white'
                        : done
                          ? 'bg-leaf text-teal-950'
                          : 'bg-white border border-slate-300 text-slate-500'
                    }`}
                  >
                    {done ? <Check className="w-4 h-4" aria-hidden="true" /> : s.num}
                  </span>
                  <span
                    className={`text-xs lg:text-sm text-center lg:text-left font-semibold ${
                      active ? 'text-slate-900' : 'text-slate-500'
                    }`}
                  >
                    {s.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </nav>

        {chosenServices.length > 0 && (
          <div className="hidden lg:block rounded-3xl bg-teal-900 text-white p-5 text-sm space-y-3">
            <div className="font-bold text-leaf">La tua richiesta</div>
            <ul className="space-y-1">
              {chosenServices.map((s) => (
                <li key={s.id}>{s.name}</li>
              ))}
            </ul>
            <div className="border-t border-white/15 pt-3 tabular-nums">
              Durata: {formatDurationIT(totalDuration)}
              {selectedSlot && !dateClosedInfo && (
                <div className="mt-1 font-semibold">
                  {formatDateIT(selectedDate)} alle {selectedSlot.slot_time}
                </div>
              )}
            </div>
          </div>
        )}
      </aside>

      <div className="min-w-0">

      {/* Step 1: Servizio */}
      {step === 1 && (
        <div className="bg-white rounded-[2rem] p-5 sm:p-10 space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              1. Scegli uno o più servizi
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              La durata stimata serve a mostrarti gli orari realmente disponibili.
            </p>
          </div>

          <div className="space-y-3">
            {services.length === 0 && (
              <p className="text-sm text-slate-600">
                Servizi non disponibili al momento. Chiamaci al{' '}
                <a href={buildTelHref(businessInfo.phone)} className="font-semibold text-teal-800 underline">
                  {businessInfo.phone}
                </a>
                .
              </p>
            )}
            {services.map((srv) => {
              const checked = selectedServiceIds.includes(srv.id);
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => toggleService(srv.id)}
                  aria-pressed={checked}
                  className={`w-full text-left rounded-xl border p-4 min-h-[60px] flex items-start justify-between gap-4 transition-colors ${
                    checked
                      ? 'border-teal-700 bg-teal-50/70'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div>
                    <div className="font-semibold text-slate-900 text-base">{srv.name}</div>
                    {srv.description && (
                      <p className="text-sm text-slate-600 mt-1">{srv.description}</p>
                    )}
                    <div className="text-xs text-slate-500 mt-2 tabular-nums">
                      {formatDurationIT(srv.duration_minutes)} ·{' '}
                      {srv.price_from !== null
                        ? `Da ${formatCurrencyIT(srv.price_from)}`
                        : 'Prezzo su richiesta'}
                    </div>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                      checked
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="w-4 h-4" aria-hidden="true" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm text-slate-700 tabular-nums">
              {chosenServices.length === 0 ? (
                <span>Nessun servizio selezionato</span>
              ) : (
                <span>
                  Durata totale stimata:{' '}
                  <strong className="text-slate-900">{formatDurationIT(totalDuration)}</strong>
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={selectedServiceIds.length === 0}
              onClick={() => setStep(2)}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-teal-900 hover:bg-teal-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors"
            >
              Continua
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Animale */}
      {step === 2 && (
        <div className="bg-white rounded-[2rem] p-5 sm:p-10 space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              2. Dati del tuo animale
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Ci aiuta a preparare la postazione e i prodotti più adatti.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">
              Tipo di animale
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { id: 'cane', label: 'Cane' },
                { id: 'gatto', label: 'Gatto' },
                { id: 'altro', label: 'Altro' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSpecies(opt.id as 'cane' | 'gatto' | 'altro')}
                  className={`min-h-[48px] rounded-xl border font-semibold text-sm transition-colors ${
                    species === opt.id
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {species === 'cane' && (
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">Taglia</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {DOG_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSize(sz)}
                    className={`min-h-[44px] rounded-xl border font-medium text-sm transition-colors ${
                      size === sz
                        ? 'bg-teal-50 border-teal-700 text-teal-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pet-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Nome dell’animale
              </label>
              <input
                id="pet-name"
                type="text"
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                placeholder="Es. Leo, Mia..."
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <div>
              <label htmlFor="pet-breed" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Razza (facoltativo)
              </label>
              <input
                id="pet-breed"
                type="text"
                list="common-breeds-list"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder="Es. Barboncino, Meticcio..."
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
              <datalist id="common-breeds-list">
                {COMMON_BREEDS_IT.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label htmlFor="pet-notes" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Note utili (comportamento, nodi, allergie)
            </label>
            <textarea
              id="pet-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Segnalaci se ha pelo molto annodato, paura del phon o esigenze particolari..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Indietro
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-900 hover:bg-teal-700 text-white font-semibold text-sm"
            >
              Scegli data e ora
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Data e Orario */}
      {step === 3 && (
        <div className="bg-white rounded-[2rem] p-5 sm:p-10 space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              3. Scegli data e orario
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Durata richiesta: {formatDurationIT(totalDuration)}. Domenica e festività chiusi.
            </p>
          </div>

          {/* Quick Horizontal Date Strip */}
          <div>
            <div className="text-xs font-semibold text-slate-600 mb-2">Prossimi giorni</div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {quickDates.map((d) => {
                const isSelected = selectedDate === d.iso;
                const disabled = Boolean(d.closedReason);
                return (
                  <button
                    key={d.iso}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedDate(d.iso)}
                    title={d.closedReason || undefined}
                    className={`min-w-[64px] min-h-[64px] px-3 py-2 rounded-xl border flex flex-col items-center justify-center shrink-0 transition-colors ${
                      disabled
                        ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                        : isSelected
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-teal-400'
                    }`}
                  >
                    <span className="text-[11px] uppercase font-medium">{d.dayShort}</span>
                    <span className="text-lg font-bold tabular-nums">{d.dayNum}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Full Calendar Picker */}
          <div>
            <label htmlFor="booking-date" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Oppure scegli una data dal calendario (fino a {bookingRules.max_days_ahead} giorni)
            </label>
            <div className="relative max-w-xs">
              <Calendar
                className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="booking-date"
                type="date"
                min={minDateISO}
                max={maxDateISO}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>
          </div>

          {/* Slots Container */}
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-3">
              <Clock className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <span>Orari disponibili per {formatDateLongIT(selectedDate)}</span>
            </div>

            {dateClosedInfo ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
                {dateClosedInfo}
              </div>
            ) : slotsLoading ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="h-12 rounded-xl bg-slate-200/70 animate-pulse" />
                ))}
              </div>
            ) : slotsError ? (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
                {slotsError}
              </div>
            ) : slots.length === 0 ? (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 text-sm text-slate-700">
                Nessun orario libero rimasto per questa data con la durata selezionata. Prova un
                altro giorno o chiamaci al{' '}
                <a href={buildTelHref(businessInfo.phone)} className="font-semibold text-teal-800 underline">
                  {businessInfo.phone}
                </a>
                .
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {slots.map((slot) => {
                  const active = selectedSlot?.slot_time === slot.slot_time;
                  return (
                    <button
                      key={slot.slot_time}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`min-h-[48px] rounded-xl border font-semibold text-sm tabular-nums transition-colors ${
                        active
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-teal-500'
                      }`}
                    >
                      {slot.slot_time}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Indietro
            </button>
            <button
              type="button"
              disabled={!selectedSlot}
              onClick={() => setStep(4)}
              className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-900 hover:bg-teal-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm"
            >
              Inserisci i tuoi dati
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Dati cliente e riepilogo */}
      {step === 4 && (
        <form
          onSubmit={handleConfirmBooking}
          className="bg-white rounded-[2rem] p-5 sm:p-10 space-y-6"
        >
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              4. I tuoi dati e riepilogo
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Ti richiameremo o scriveremo per confermare l’appuntamento.
            </p>
          </div>

          {/* Honeypot field for anti-spam */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="website-field">Non compilare questo campo</label>
            <input
              id="website-field"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {/* Summary Box */}
          <div className="bg-[#FAFBFB] rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
            <div className="font-semibold text-slate-900 mb-1">Riepilogo richiesta</div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Data e ora</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatDateIT(selectedDate)} · {selectedSlot?.slot_time}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Servizi ({formatDurationIT(totalDuration)})</span>
              <span className="font-medium text-slate-900 text-right">
                {chosenServices.map((s) => s.name).join(', ')}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Animale</span>
              <span className="font-medium text-slate-900 text-right">
                {petName || species} {species === 'cane' ? `· Taglia ${size}` : ''}
                {breed ? ` · ${breed}` : ''}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="owner-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Nome e cognome *
              </label>
              <input
                id="owner-name"
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Es. Maria Rossi"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="owner-phone" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Numero di telefono *
                </label>
                <input
                  id="owner-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Es. 333 1234567"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label htmlFor="owner-email" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Email (facoltativa)
                </label>
                <input
                  id="owner-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@esempio.it"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
            </div>

            <label className="flex items-start gap-3 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={privacyAccepted}
                onChange={(e) => setPrivacyAccepted(e.target.checked)}
                className="mt-1 w-5 h-5 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
              />
              <span className="text-sm text-slate-600 leading-snug">
                Ho letto e accetto l’{' '}
                <Link to="/privacy-policy" target="_blank" className="text-teal-800 font-medium underline">
                  Informativa sulla Privacy
                </Link>{' '}
                per la gestione della richiesta di appuntamento. *
              </span>
            </label>
          </div>

          {submitError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-sm text-rose-800">
              {submitError}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Indietro
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-teal-900 hover:bg-teal-700 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
            >
              {submitting ? 'Invio in corso...' : 'Conferma prenotazione'}
            </button>
          </div>
        </form>
      )}
      </div>
    </div>
  );
}
