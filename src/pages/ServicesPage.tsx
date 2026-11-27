import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildTelHref, formatCurrencyIT, formatDurationIT } from '../lib/formatters';

export function ServicesPage() {
  const { services, businessInfo, loading } = useApp();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="max-w-2xl mb-10">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
          Servizi di toelettatura
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Trattamenti dedicati a cani e gatti, eseguiti con prodotti delicati e attenzione al benessere
          dell’animale. Le tariffe variano in base a taglia, tipo di pelo e stato del mantello.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <p className="text-slate-600">
            Nessun servizio pubblicato al momento. Chiamaci al {businessInfo.phone} per informazioni.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {services.map((service, idx) => (
            <article
              key={service.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-2 tabular-nums">
                  <span>{String(idx + 1).padStart(2, '0')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    Durata indicativa: {formatDurationIT(service.duration_minutes)}
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 mb-2">
                  {service.name}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  {service.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-slate-500 block">Tariffa</span>
                  <span className="text-base font-bold text-slate-900 tabular-nums">
                    {service.price_from !== null
                      ? `A partire da ${formatCurrencyIT(service.price_from)}`
                      : 'Su richiesta'}
                  </span>
                </div>
                <Link
                  to={`/prenota?service=${service.id}`}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Prenota
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="mt-12 bg-teal-50 border border-teal-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900 mb-1">
            Hai dubbi su quale trattamento scegliere?
          </h3>
          <p className="text-sm text-slate-700">
            Chiamaci in salone per un consiglio personalizzato in base alla razza e alle condizioni del pelo.
          </p>
        </div>
        <a
          href={buildTelHref(businessInfo.phone)}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-teal-300 text-teal-900 font-semibold text-sm whitespace-nowrap hover:bg-teal-100 transition-colors"
        >
          <Phone className="w-4 h-4" aria-hidden="true" />
          Chiama {businessInfo.phone}
        </a>
      </div>
    </div>
  );
}
