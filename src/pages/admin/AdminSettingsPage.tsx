import { useEffect, useState } from 'react';
import { Lock, Save, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { saveAdminSetting, uploadLogoFile } from '../../lib/api';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { showError } from '../../lib/formatters';
import { AboutContent, BookingRules, BusinessInfo } from '../../types';

export function AdminSettingsPage() {
  const { businessInfo, bookingRules, aboutContent, refreshPublicData } = useApp();

  const [info, setInfo] = useState<BusinessInfo>(businessInfo);
  const [rules, setRules] = useState<BookingRules>(bookingRules);
  const [about, setAbout] = useState<AboutContent>(aboutContent);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const [logoUploading, setLogoUploading] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');

  // Compared by content: reloading one section must not discard unsaved edits in the others
  const infoKey = JSON.stringify(businessInfo);
  const rulesKey = JSON.stringify(bookingRules);
  const aboutKey = JSON.stringify(aboutContent);
  useEffect(() => setInfo(businessInfo), [infoKey]);
  useEffect(() => setRules(bookingRules), [rulesKey]);
  useEffect(() => setAbout(aboutContent), [aboutKey]);

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMessage('');
    try {
      await Promise.all([
        saveAdminSetting('business_info', info),
        saveAdminSetting('booking_rules', rules),
        saveAdminSetting('about_content', about),
      ]);
      await refreshPublicData();
      setSavedMessage('Impostazioni salvate con successo.');
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const url = await uploadLogoFile(file);
      const updated = { ...info, logo_url: url };
      setInfo(updated);
      await saveAdminSetting('business_info', updated);
      await refreshPublicData();
    } catch (err) {
      showError(err);
    } finally {
      setLogoUploading(false);
      // Allows selecting the same file again
      e.target.value = '';
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwMessage('');
    if (!isSupabaseConfigured || !supabase) {
      setPwError('Disponibile dopo aver collegato Supabase Auth.');
      return;
    }
    if (newPassword.length < 8) {
      setPwError('La nuova password deve avere almeno 8 caratteri.');
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setPwError(error.message);
    } else {
      setPwMessage('Password aggiornata.');
      setNewPassword('');
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">Impostazioni</h1>
        <p className="text-sm text-slate-600">
          Dati del salone, social, logo, regole di prenotazione e sicurezza account.
        </p>
      </div>

      <form onSubmit={handleSaveAll} className="space-y-6">
        {/* Business Info */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Informazioni attività e contatti
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome attività
              </label>
              <input
                type="text"
                value={info.name}
                onChange={(e) => setInfo({ ...info, name: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Telefono principale
              </label>
              <input
                type="text"
                value={info.phone}
                onChange={(e) => setInfo({ ...info, phone: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Numero WhatsApp
              </label>
              <input
                type="text"
                value={info.whatsapp}
                onChange={(e) => setInfo({ ...info, whatsapp: e.target.value })}
                placeholder="Es. 333 1234567"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={info.email}
                onChange={(e) => setInfo({ ...info, email: e.target.value })}
                placeholder="info@animalworldcatania.it"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Indirizzo</label>
              <input
                type="text"
                value={info.address}
                onChange={(e) => setInfo({ ...info, address: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                URL Instagram
              </label>
              <input
                type="url"
                value={info.instagram_url}
                onChange={(e) => setInfo({ ...info, instagram_url: e.target.value })}
                placeholder="https://instagram.com/..."
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                URL Facebook
              </label>
              <input
                type="url"
                value={info.facebook_url}
                onChange={(e) => setInfo({ ...info, facebook_url: e.target.value })}
                placeholder="https://facebook.com/..."
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">URL TikTok</label>
              <input
                type="url"
                value={info.tiktok_url}
                onChange={(e) => setInfo({ ...info, tiktok_url: e.target.value })}
                placeholder="https://tiktok.com/@..."
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Logo del salone
              </label>
              <div className="flex items-center gap-3">
                <label className="min-h-[44px] px-4 rounded-xl border border-slate-300 hover:bg-slate-50 inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {logoUploading ? 'Caricamento...' : 'Carica logo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {info.logo_url && (
                  <button
                    type="button"
                    onClick={() => setInfo({ ...info, logo_url: '' })}
                    className="text-xs font-semibold text-rose-700 hover:underline"
                  >
                    Rimuovi logo
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Chi siamo */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Testo "Chi siamo"</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Descrizione del salone
            </label>
            <textarea
              rows={4}
              value={about.body}
              onChange={(e) => setAbout({ ...about, body: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nota o presentazione team
            </label>
            <textarea
              rows={2}
              value={about.team_note || ''}
              onChange={(e) => setAbout({ ...about, team_note: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </section>

        {/* Booking Rules */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Regole prenotazioni online
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Intervallo slot (minuti)
              </label>
              <input
                type="number"
                min="15"
                step="15"
                value={rules.slot_step_minutes}
                onChange={(e) =>
                  setRules({ ...rules, slot_step_minutes: Number(e.target.value || 30) })
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Giorni prenotabili in anticipo
              </label>
              <input
                type="number"
                min="1"
                max="180"
                value={rules.max_days_ahead}
                onChange={(e) =>
                  setRules({ ...rules, max_days_ahead: Number(e.target.value || 60) })
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Appuntamenti paralleli max
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={rules.max_parallel_appointments}
                onChange={(e) =>
                  setRules({ ...rules, max_parallel_appointments: Number(e.target.value || 1) })
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
              />
            </div>
          </div>
        </section>

        {savedMessage && (
          <div className="rounded-xl bg-teal-50 border border-teal-200 p-3 text-sm text-teal-900">
            {savedMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Salvataggio...' : 'Salva tutte le impostazioni'}
        </button>
      </form>

      {/* Change Password */}
      <form
        onSubmit={handlePasswordChange}
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-teal-700" />
          <h2 className="font-display text-lg font-bold text-slate-900">Cambia password</h2>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="password"
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Nuova password (minimo 8 caratteri)"
            className="flex-1 min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold whitespace-nowrap"
          >
            Aggiorna password
          </button>
        </div>
        {pwMessage && <p className="text-sm text-teal-800">{pwMessage}</p>}
        {pwError && <p className="text-sm text-rose-700">{pwError}</p>}
      </form>
    </div>
  );
}
