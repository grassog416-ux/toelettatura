import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitContactMessage } from '../lib/api';
import {
  buildTelHref,
  buildWhatsAppHref,
  groupBusinessHoursByWeekday,
  isSafeHttpUrl,
  validateItalianPhone,
} from '../lib/formatters';

export function ContactPage() {
  const { businessInfo, businessHours } = useApp();
  const groupedHours = groupBusinessHoursByWeekday(businessHours);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Inserisci il tuo nome.');
      return;
    }
    const phoneCheck = validateItalianPhone(phone);
    if (!phoneCheck.valid) {
      setError('Inserisci un numero di telefono valido.');
      return;
    }
    if (message.trim().length < 4) {
      setError('Scrivi un breve messaggio.');
      return;
    }
    if (!privacyAccepted) {
      setError('Accetta l’informativa sulla privacy per inviare il messaggio.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage(name, phoneCheck.normalized, message);
      setSent(true);
      setName('');
      setPhone('');
      setMessage('');
      setPrivacyAccepted(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante l’invio.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
          Contatti e orari
        </h1>
        <p className="text-base text-slate-600">
          Passa a trovarci in negozio a Catania, chiamaci oppure scrivici tramite il modulo qui sotto.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Direct Contacts & Hours */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900">Recapiti</h2>

            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{businessInfo.address}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
                <a
                  href={buildTelHref(businessInfo.phone)}
                  className="font-semibold text-teal-800 hover:underline tabular-nums"
                >
                  {businessInfo.phone}
                </a>
              </div>
              {businessInfo.email && (
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
                  <a href={`mailto:${businessInfo.email}`} className="text-teal-800 hover:underline">
                    {businessInfo.email}
                  </a>
                </div>
              )}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row lg:flex-col gap-2.5">
              <a
                href={buildTelHref(businessInfo.phone)}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                Chiama {businessInfo.phone}
              </a>

              {businessInfo.whatsapp ? (
                <a
                  href={buildWhatsAppHref(
                    businessInfo.whatsapp,
                    'Ciao Animal World, vorrei informazioni per la toelettatura.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  Scrivici su WhatsApp
                </a>
              ) : (
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 text-xs text-slate-600 text-center">
                  WhatsApp: numero in fase di attivazione (configurabile da Impostazioni)
                </div>
              )}
            </div>

            {/* Social links rendered only if configured */}
            {((businessInfo.instagram_url && isSafeHttpUrl(businessInfo.instagram_url)) ||
              (businessInfo.facebook_url && isSafeHttpUrl(businessInfo.facebook_url)) ||
              (businessInfo.tiktok_url && isSafeHttpUrl(businessInfo.tiktok_url))) && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-4 text-sm font-medium">
                {businessInfo.instagram_url && isSafeHttpUrl(businessInfo.instagram_url) && (
                  <a
                    href={businessInfo.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-teal-800 hover:underline"
                  >
                    Instagram
                  </a>
                )}
                {businessInfo.facebook_url && isSafeHttpUrl(businessInfo.facebook_url) && (
                  <a
                    href={businessInfo.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-teal-800 hover:underline"
                  >
                    Facebook
                  </a>
                )}
                {businessInfo.tiktok_url && isSafeHttpUrl(businessInfo.tiktok_url) && (
                  <a
                    href={businessInfo.tiktok_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-teal-800 hover:underline"
                  >
                    TikTok
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-teal-700" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-slate-900">Orari di apertura</h2>
            </div>
            <dl className="space-y-2 text-sm">
              {groupedHours.map((row) => (
                <div
                  key={row.weekday}
                  className="flex justify-between gap-4 py-1.5 border-b border-slate-100 last:border-b-0"
                >
                  <dt className="font-medium text-slate-700">{row.label}</dt>
                  <dd
                    className={`tabular-nums text-right ${
                      row.ranges.length === 0 ? 'text-slate-500' : 'text-slate-900 font-medium'
                    }`}
                  >
                    {row.formatted}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Right: Contact Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-slate-900 mb-2">
            Inviaci un messaggio
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            Per richieste su accessori, alimenti o disponibilità particolari, compila il modulo.
          </p>

          {sent ? (
            <div className="rounded-xl bg-teal-50 border border-teal-200 p-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-teal-700 mx-auto" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-slate-900">Messaggio inviato!</h3>
              <p className="text-sm text-slate-700">
                Grazie per averci contattato. Ti risponderemo al più presto.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="text-sm font-semibold text-teal-800 hover:underline"
              >
                Invia un altro messaggio
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="contact-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Nome e cognome *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Il tuo nome"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div>
                <label htmlFor="contact-phone" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Numero di telefono *
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Es. 333 1234567"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Messaggio *
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Come possiamo aiutarti?"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={privacyAccepted}
                  onChange={(e) => setPrivacyAccepted(e.target.checked)}
                  className="mt-1 w-5 h-5 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span className="text-sm text-slate-600">
                  Acconsento al trattamento dei dati secondo l’{' '}
                  <Link to="/privacy-policy" className="text-teal-800 font-medium underline">
                    Informativa sulla Privacy
                  </Link>
                  . *
                </span>
              </label>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-50 text-white font-semibold text-sm transition-colors"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                {submitting ? 'Invio in corso...' : 'Invia messaggio'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Embedded Map */}
      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 h-80 sm:h-96">
        <iframe
          title="Dove siamo - Animal World Via Gesualdo Manzella Frontini 6 Catania"
          src="https://maps.google.com/maps?q=Animal+World,+Via+Gesualdo+Manzella+Frontini+6,+95122+Catania&output=embed"
          className="w-full h-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </div>
  );
}
