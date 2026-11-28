import { Link } from 'react-router-dom';
import { Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildTelHref, formatCurrencyIT, formatDurationIT } from '../lib/formatters';

export function ServicesPage() {
  const { services, businessInfo, loading } = useApp();

  return (
    <div>
      <header className="bg-teal-900 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-20 text-center">
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight mb-5">
            Servizi di toelettatura
          </h1>
          <p className="text-teal-100 leading-relaxed max-w-2xl mx-auto">
            Trattamenti dedicati a cani e gatti, eseguiti con prodotti delicati e attenzione al
            benessere dell’animale. Le tariffe variano in base a taglia, tipo di pelo e stato del
            mantello.
          </p>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10 items-start">
        {/* Price list */}
        <div className="rounded-3xl bg-white px-5 sm:px-10 py-4">
          {loading ? (
            <div className="space-y-4 py-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 rounded-2xl bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : services.length === 0 ? (
            <p className="py-6 text-center text-slate-600">
              Nessun servizio pubblicato al momento. Chiamaci al {businessInfo.phone} per
              informazioni.
            </p>
          ) : (
            <ul className="divide-y divide-dashed divide-slate-300">
              {services.map((service) => (
                <li key={service.id} className="py-7">
                  <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-teal-950">
                      {service.name}
                    </h2>
                    <span
                      aria-hidden="true"
                      className="hidden sm:block flex-1 border-b-2 border-dotted border-slate-300"
                    />
                    <span className="font-display text-lg font-extrabold text-teal-700 tabular-nums whitespace-nowrap">
                      {service.price_from !== null
                        ? `Da ${formatCurrencyIT(service.price_from)}`
                        : 'Su richiesta'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mt-2 max-w-xl">
                    {service.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-4">
                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900 tabular-nums">
                      Durata indicativa: {formatDurationIT(service.duration_minutes)}
                    </span>
                    <Link
                      to={`/prenota?service=${service.id}`}
                      className="min-h-[40px] inline-flex items-center px-5 rounded-full border border-teal-900 text-teal-900 hover:bg-teal-900 hover:text-white text-sm font-semibold transition-colors"
                    >
                      Prenota
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Advice panel */}
        <aside className="lg:sticky lg:top-28 rounded-3xl bg-leaf-soft p-7">
          <h3 className="font-display text-2xl font-extrabold text-slate-900 mb-3">
            Hai dubbi su quale trattamento scegliere?
          </h3>
          <p className="text-sm text-slate-700 mb-6">
            Chiamaci in salone per un consiglio personalizzato in base alla razza e alle condizioni
            del pelo.
          </p>
          <a
            href={buildTelHref(businessInfo.phone)}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-teal-900 hover:bg-teal-700 text-white font-semibold text-sm"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            Chiama {businessInfo.phone}
          </a>
        </aside>
      </div>
    </div>
  );
}
