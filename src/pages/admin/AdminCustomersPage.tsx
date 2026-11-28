import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Download,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { softDeleteAdminCustomer, upsertAdminCustomerWithPets } from '../../lib/api';
import { COMMON_BREEDS_IT, DOG_SIZES } from '../../lib/constants';
import {
  APPOINTMENT_STATUS_LABELS,
  buildTelHref,
  buildWhatsAppHref,
  exportToCSV,
  formatCurrencyIT,
  formatDateIT,
  showError,
} from '../../lib/formatters';
import { CustomerWithPets, Pet } from '../../types';

interface EditablePet {
  id?: string;
  name: string;
  species: string;
  breed: string;
  size: string;
  usual_price: string;
  notes: string;
}

export function AdminCustomersPage() {
  const { customers, reloadAdminData, loading } = useAdminData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'last_visit'>('name');

  // Card Editor Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerWithPets | null>(null);
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [pets, setPets] = useState<EditablePet[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const openNewCard = () => {
    setEditingCustomer(null);
    setOwnerName('');
    setPhone('');
    setEmail('');
    setCustomerNotes('');
    setPets([
      {
        name: '',
        species: 'cane',
        breed: '',
        size: 'Media',
        usual_price: '',
        notes: '',
      },
    ]);
    setError('');
    setConfirmDelete(false);
    setModalOpen(true);
  };

  const openCustomerCard = (cust: CustomerWithPets) => {
    setEditingCustomer(cust);
    setOwnerName(cust.owner_name);
    setPhone(cust.phone);
    setEmail(cust.email || '');
    setCustomerNotes(cust.notes || '');

    // Compute average completed payment as smart prefill suggestion if usual_price is null
    const completedWithAmount = (cust.appointments || []).filter(
      (a) => a.status === 'completed' && a.amount_paid !== null
    );
    const avgAmount =
      completedWithAmount.length > 0
        ? (
            completedWithAmount.reduce((acc, a) => acc + Number(a.amount_paid || 0), 0) /
            completedWithAmount.length
          ).toFixed(2)
        : '';

    if (cust.pets.length > 0) {
      setPets(
        cust.pets.map((p: Pet) => ({
          id: p.id,
          name: p.name,
          species: p.species || 'cane',
          breed: p.breed || '',
          size: p.size || 'Media',
          usual_price:
            p.usual_price !== null && p.usual_price !== undefined
              ? String(p.usual_price)
              : avgAmount,
          notes: p.notes || '',
        }))
      );
    } else {
      setPets([
        {
          name: '',
          species: 'cane',
          breed: '',
          size: 'Media',
          usual_price: avgAmount,
          notes: '',
        },
      ]);
    }
    setError('');
    setConfirmDelete(false);
    setModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openNewCard();
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams]);

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = customers.filter((c) => {
      if (!q) return true;
      return (
        c.owner_name.toLowerCase().includes(q) ||
        c.phone.replace(/\s/g, '').includes(q.replace(/\s/g, '')) ||
        c.pets.some(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.breed || '').toLowerCase().includes(q)
        )
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'last_visit') {
        const da = a.last_visit ? new Date(a.last_visit).getTime() : 0;
        const db = b.last_visit ? new Date(b.last_visit).getTime() : 0;
        return db - da;
      }
      return a.owner_name.localeCompare(b.owner_name, 'it');
    });
  }, [customers, query, sortBy]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!ownerName.trim() || !phone.trim()) {
      setError('Nome del proprietario e numero di telefono sono obbligatori.');
      return;
    }

    setSaving(true);
    try {
      await upsertAdminCustomerWithPets(
        {
          id: editingCustomer?.id,
          owner_name: ownerName,
          phone,
          email: email || null,
          notes: customerNotes,
        },
        pets.map((p) => ({
          id: p.id,
          name: p.name || 'Amico a 4 zampe',
          species: p.species,
          breed: p.breed,
          size: p.species === 'cane' ? p.size : null,
          usual_price:
            p.usual_price.trim() === '' ? null : Number(p.usual_price.replace(',', '.')),
          notes: p.notes,
        }))
      );
      await reloadAdminData();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore nel salvataggio della scheda.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingCustomer) return;
    setSaving(true);
    try {
      await softDeleteAdminCustomer(editingCustomer.id);
      await reloadAdminData();
      setModalOpen(false);
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'Proprietario',
      'Telefono',
      'Email',
      'Animali (Razza / Taglia / Abituale)',
      'Visite completate',
      'Totale speso (€)',
      'Ultima visita',
    ];
    const rows = filteredCustomers.map((c) => [
      c.owner_name,
      c.phone,
      c.email || '',
      c.pets
        .map(
          (p) =>
            `${p.name} (${p.breed || p.species}${p.size ? `, ${p.size}` : ''}${
              p.usual_price !== null ? `, € ${Number(p.usual_price).toFixed(2)}` : ''
            })`
        )
        .join(' | '),
      c.visits_count || 0,
      Number(c.total_spent || 0).toFixed(2),
      c.last_visit ? formatDateIT(c.last_visit) : '',
    ]);
    exportToCSV(`clienti-animal-world-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Clienti — Schede cliente
          </h1>
          <p className="text-sm text-slate-600">
            Rubrica proprietari, animali, razza, tariffa abituale e storico appuntamenti.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold"
          >
            <Download className="w-4 h-4" />
            Esporta CSV
          </button>
          <button
            type="button"
            onClick={openNewCard}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
          >
            <UserPlus className="w-4 h-4" />
            Nuovo cliente
          </button>
        </div>
      </div>

      {/* Search & Sort */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca per telefono, proprietario, nome animale o razza..."
            className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-10 pr-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'name' | 'last_visit')}
          className="min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm bg-white"
        >
          <option value="name">Ordina: Nome (A–Z)</option>
          <option value="last_visit">Ordina: Ultima visita</option>
        </select>
      </div>

      {/* Customer Cards List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">
            {query
              ? 'Nessun cliente corrisponde alla ricerca.'
              : 'Nessun cliente ancora. Aggiungi il primo!'}
          </p>
          {!query && (
            <button
              type="button"
              onClick={openNewCard}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-semibold"
            >
              <UserPlus className="w-4 h-4" />
              Aggiungi il primo cliente
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCustomers.map((cust) => (
            <button
              key={cust.id}
              type="button"
              onClick={() => openCustomerCard(cust)}
              className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-teal-400 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {cust.owner_name}
                    </h2>
                    <div className="font-mono text-sm font-semibold text-teal-800 tabular-nums">
                      {cust.phone}
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-500 tabular-nums">
                    <div>{cust.visits_count || 0} visite</div>
                    <div className="font-semibold text-slate-800">
                      {formatCurrencyIT(cust.total_spent || 0)}
                    </div>
                  </div>
                </div>

                {cust.pets.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    {cust.pets.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between text-sm text-slate-700"
                      >
                        <span>
                          <strong>{p.name}</strong>
                          {p.breed ? ` · ${p.breed}` : ` · ${p.species}`}
                          {p.size ? ` (${p.size})` : ''}
                        </span>
                        {p.usual_price !== null && (
                          <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                            {formatCurrencyIT(p.usual_price)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="text-xs text-slate-500 flex justify-between">
                <span>Creato il {formatDateIT(cust.created_at)}</span>
                <span>
                  {cust.last_visit ? `Ultimo app.: ${formatDateIT(cust.last_visit)}` : 'Nessuna visita'}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Scheda Cliente Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-6"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  {editingCustomer ? 'Scheda Cliente' : 'Nuova Scheda Cliente'}
                </h2>
                {editingCustomer && (
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    Creata il {formatDateIT(editingCustomer.created_at)} · Visite:{' '}
                    {editingCustomer.visits_count || 0} · Totale speso:{' '}
                    {formatCurrencyIT(editingCustomer.total_spent || 0)}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Call / WhatsApp when editing */}
            {editingCustomer && phone && (
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={buildTelHref(phone)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 text-white text-sm font-semibold"
                >
                  <Phone className="w-4 h-4" />
                  Chiama {phone}
                </a>
                <a
                  href={buildWhatsAppHref(phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 text-white text-sm font-semibold"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </a>
              </div>
            )}

            {/* Owner Section */}
            <div className="space-y-3">
              <h3 className="font-display text-sm font-bold text-slate-900">Dati proprietario</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Numero di telefono *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Es. 333 1234567"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nome del proprietario *
                  </label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Es. Mario Rossi"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email (facoltativa)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>

            {/* Pets Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Animali ({pets.length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setPets((prev) => [
                      ...prev,
                      {
                        name: '',
                        species: 'cane',
                        breed: '',
                        size: 'Media',
                        usual_price: '',
                        notes: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:underline"
                >
                  <Plus className="w-4 h-4" />
                  Aggiungi un altro animale
                </button>
              </div>

              <datalist id="customer-breeds-list">
                {COMMON_BREEDS_IT.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>

              {pets.map((pet, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-[#FAFBFB] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">
                      Animale {idx + 1}
                    </span>
                    {pets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPets((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs font-semibold text-rose-700 hover:underline"
                      >
                        Rimuovi
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nome dell’animale
                      </label>
                      <input
                        type="text"
                        value={pet.name}
                        onChange={(e) =>
                          setPets((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                          )
                        }
                        placeholder="Es. Briciola"
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tipo di cane (razza) / Specie
                      </label>
                      <input
                        type="text"
                        list="customer-breeds-list"
                        value={pet.breed}
                        onChange={(e) =>
                          setPets((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, breed: e.target.value } : x))
                          )
                        }
                        placeholder="Es. Barboncino, Gatto Europeo..."
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Specie
                      </label>
                      <select
                        value={pet.species}
                        onChange={(e) =>
                          setPets((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, species: e.target.value } : x))
                          )
                        }
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                      >
                        <option value="cane">Cane</option>
                        <option value="gatto">Gatto</option>
                        <option value="altro">Altro</option>
                      </select>
                    </div>
                    {pet.species === 'cane' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Taglia
                        </label>
                        <select
                          value={pet.size}
                          onChange={(e) =>
                            setPets((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, size: e.target.value } : x))
                            )
                          }
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        >
                          {DOG_SIZES.map((sz) => (
                            <option key={sz} value={sz}>
                              {sz}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Quanto paga abitualmente (€)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={pet.usual_price}
                        onChange={(e) =>
                          setPets((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, usual_price: e.target.value } : x
                            )
                          )
                        }
                        placeholder="Es. 35.00"
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Note (comportamento, allergie, taglio preferito...)
                    </label>
                    <textarea
                      rows={2}
                      value={pet.notes}
                      onChange={(e) =>
                        setPets((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, notes: e.target.value } : x))
                        )
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Appointment History */}
            {editingCustomer && (
              <div className="space-y-2.5 pt-2 border-t border-slate-200">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Storico appuntamenti
                </h3>
                {(editingCustomer.appointments || []).length === 0 ? (
                  <p className="text-xs text-slate-500">Nessun appuntamento registrato.</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-44 overflow-y-auto">
                    {(editingCustomer.appointments || []).map((a) => (
                      <div
                        key={a.id}
                        className="px-3.5 py-2.5 text-xs flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-semibold text-slate-900 tabular-nums">
                            {formatDateIT(a.start_at)} ·{' '}
                            {APPOINTMENT_STATUS_LABELS[a.status].label}
                          </div>
                          <div className="text-slate-600">
                            {a.services.map((s) => s.name).join(', ') || 'Toelettatura'}
                          </div>
                        </div>
                        <div className="font-mono font-bold text-slate-900 tabular-nums">
                          {a.amount_paid !== null ? formatCurrencyIT(a.amount_paid) : '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200">
              {editingCustomer ? (
                !confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 rounded-xl text-sm font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    Elimina scheda
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={saving}
                    className="min-h-[44px] px-4 rounded-xl bg-rose-700 text-white text-sm font-semibold"
                  >
                    Conferma eliminazione
                  </button>
                )
              ) : (
                <div />
              )}

              <button
                type="submit"
                disabled={saving}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm"
              >
                {saving ? 'Salvataggio...' : 'Salva scheda cliente'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
