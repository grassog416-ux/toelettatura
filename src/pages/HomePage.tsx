import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  HeartHandshake,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ABOUT_IMAGE_PATH, HERO_IMAGE_PATH } from '../lib/constants';
import {
  buildTelHref,
  formatCurrencyIT,
  formatDurationIT,
  groupBusinessHoursByWeekday,
} from '../lib/formatters';
import { SafeImage } from '../components/SafeImage';

const BENEFITS = [
  {
    icon: HeartHandshake,
    title: 'Cura e professionalità',
    description:
      'Ogni trattamento viene eseguito con calma, attenzione e rispetto dei tempi del tuo cane o gatto.',
  },
  {
    icon: Sparkles,
    title: 'Prodotti di qualità',
    description:
      'Utilizziamo shampoo e lozioni delicate selezionate in base al tipo di cute e di mantello.',
  },
  {
    icon: ShieldCheck,
    title: 'Ambiente tranquillo',
    description:
      'Spazi puliti, ordinati e attrezzati per ridurre lo stress durante bagno, asciugatura e taglio.',
  },
  {
    icon: CalendarCheck,
    title: 'Prenotazione semplice',
    description:
      'Scegli il servizio, il giorno e l’orario online in meno di due minuti, senza attese telefoniche.',
  },
];

export function HomePage() {
  const { businessInfo, services, businessHours, galleryImages } = useApp();
  const highlightedServices = services.slice(0, 4);
  const galleryPreview = galleryImages.slice(0, 4);
  const groupedHours = groupBusinessHoursByWeekday(businessHours);

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs sm:text-sm font-semibold text-teal-800 tracking-wide mb-3">
                Catania · Via Gesualdo Manzella Frontini, 6
              </p>
              <h1
                className="font-display font-extrabold text-slate-900 tracking-tight leading-[1.1] mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Toelettatura per cani e gatti a Catania
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                Cura delicata del mantello, bagni specifici e taglio su misura nel cuore di Catania.
                In negozio trovi anche una selezione di accessori e alimenti per i tuoi animali domestici.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <Link
                  to="/prenota"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold text-base transition-colors whitespace-nowrap"
                >
                  Prenota ora
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <a
                  href={buildTelHref(businessInfo.phone)}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 font-semibold text-base transition-colors whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  Chiama {businessInfo.phone}
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] sm:min-h-[340px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <SafeImage
                  src={HERO_IMAGE_PATH}
                  alt="Toelettatura professionale per cani presso Animal World Catania"
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Servizi in evidenza */}
      <section className="py-14 sm:py-20 bg-[#FAFBFB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                I nostri servizi
              </h2>
              <p className="text-slate-600 mt-2 max-w-2xl">
                Trattamenti pensati per il benessere di cani di ogni taglia e gatti.
              </p>
            </div>
            <Link
              to="/servizi"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:text-teal-950 whitespace-nowrap"
            >
              Vedi tutti i servizi
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {highlightedServices.map((service, idx) => (
              <div
                key={service.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between hover:border-teal-300 transition-colors"
              >
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-2 tabular-nums">
                    0{idx + 1} · {formatDurationIT(service.duration_minutes)}
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 mb-2">
                    {service.name}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5">
                    {service.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-slate-800 tabular-nums">
                    {service.price_from !== null
                      ? `Da ${formatCurrencyIT(service.price_from)}`
                      : 'Prezzo su richiesta'}
                  </span>
                  <Link
                    to={`/prenota?service=${service.id}`}
                    className="text-sm font-semibold text-teal-800 hover:text-teal-950 whitespace-nowrap"
                  >
                    Prenota
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Perché scegliere Animal World */}
      <section className="py-14 sm:py-20 bg-white border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="aspect-[16/10] lg:aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200">
                <SafeImage
                  src={ABOUT_IMAGE_PATH}
                  alt="Interno del salone e area accessori di Animal World Catania"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-3">
                Perché scegliere Animal World
              </h2>
              <p className="text-slate-600 mb-8 max-w-2xl">
                Un punto di riferimento di quartiere a Catania per l’igiene, la cura del pelo e gli
                accessori di tutti i giorni.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {BENEFITS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="space-y-2">
                      <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 text-teal-700 flex items-center justify-center">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Galleria Preview */}
      <section className="py-14 sm:py-20 bg-[#FAFBFB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Dal nostro salone
              </h2>
              <p className="text-slate-600 mt-1">
                Alcuni scatti dei nostri amici a quattro zampe e degli spazi di Animal World.
              </p>
            </div>
            <Link
              to="/galleria"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:text-teal-950 whitespace-nowrap"
            >
              Apri tutta la galleria
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {galleryPreview.map((img) => (
              <Link
                key={img.id}
                to="/galleria"
                className="group block aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
              >
                <SafeImage
                  src={img.url}
                  alt={img.caption || 'Foto toelettatura Animal World Catania'}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Orari, Indirizzo e Mappa */}
      <section className="py-14 sm:py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 bg-[#FAFBFB] rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-slate-900 mb-5">
                  Orari e sede
                </h2>

                <div className="space-y-3 text-sm text-slate-700 mb-6 pb-6 border-b border-slate-200">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{businessInfo.address}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                    <a
                      href={buildTelHref(businessInfo.phone)}
                      className="font-semibold text-teal-800 hover:underline"
                    >
                      {businessInfo.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-3">
                  <Clock className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  <span>Orari di apertura</span>
                </div>
                <dl className="space-y-2 text-sm">
                  {groupedHours.map((row) => (
                    <div
                      key={row.weekday}
                      className="flex justify-between gap-4 py-1 border-b border-slate-200/70 last:border-b-0"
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

            <div className="lg:col-span-7 min-h-[320px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <iframe
                title="Mappa Animal World Catania - Via Gesualdo Manzella Frontini 6"
                src="https://maps.google.com/maps?q=Via+Gesualdo+Manzella+Frontini+6,+95122+Catania&output=embed"
                className="w-full h-full min-h-[320px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Final CTA Banner */}
      <section className="py-12 sm:py-16 bg-teal-800 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mb-3">
            Prenota la prossima toelettatura
          </h2>
          <p className="text-teal-100 text-base sm:text-lg max-w-xl mx-auto mb-7">
            Scegli giorno e orario disponibili online oppure chiamaci direttamente in negozio.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/prenota"
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold transition-colors"
            >
              Prenota appuntamento
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <a
              href={buildTelHref(businessInfo.phone)}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-white text-teal-900 hover:bg-teal-50 font-semibold transition-colors"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              {businessInfo.phone}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
