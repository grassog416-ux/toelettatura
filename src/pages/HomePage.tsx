import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bath,
  Calendar,
  ChevronRight,
  Heart,
  MapPin,
  PawPrint,
  Play,
  Scissors,
  SprayCan,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ABOUT_IMAGE_PATH,
  HOME_BATH_IMAGE_PATH,
  HOME_CAT_IMAGE_PATH,
} from '../lib/constants';
import { formatCurrencyIT, formatDurationIT, groupBusinessHoursByWeekday } from '../lib/formatters';
import { SafeImage } from '../components/SafeImage';

const HIGHLIGHTS = [
  { icon: Bath, title: 'Bagno e igiene', style: 'bg-leaf-soft lg:-rotate-2' },
  { icon: Scissors, title: 'Taglio su misura', style: 'bg-white lg:rotate-1 lg:translate-x-3' },
  { icon: SprayCan, title: 'Trattamenti specifici', style: 'bg-leaf-soft lg:-rotate-1' },
];

// Check that these numbers are true before publishing the site
const STATS = [
  { icon: Users, value: '+300', label: 'Clienti felici' },
  { icon: PawPrint, value: '100%', label: 'Cura e sicurezza' },
];

const REASONS = [
  { icon: Heart, title: 'Ambiente sicuro e sereno' },
  { icon: Award, title: 'Prodotti professionali' },
  { icon: PawPrint, title: 'Attenzione personalizzata' },
];

// Mosaic: one large photo, one wide and two small ones
const MOSAIC = ['col-span-2 row-span-2', 'col-span-2', 'col-span-1', 'col-span-1'];

export function HomePage() {
  const { businessInfo, services, businessHours, galleryImages } = useApp();
  const highlightedServices = services.slice(0, 4);
  const galleryPreview = galleryImages.slice(0, 4);
  const groupedHours = groupBusinessHoursByWeekday(businessHours);

  return (
    <div>
      {/* 1. Hero: curved photo, headline, three service cards */}
      <section className="relative overflow-hidden">
        <div className="relative h-72 sm:h-96 lg:absolute lg:inset-y-0 lg:left-0 lg:h-auto lg:w-[34%]">
          <div aria-hidden="true" className="hero-curve hidden lg:block absolute inset-y-0 left-0 w-[104%] bg-leaf" />
          <div className="hero-curve absolute inset-0">
            <SafeImage
              src={HOME_BATH_IMAGE_PATH}
              alt="Barboncino avvolto in un asciugamano dopo il bagno"
              loading="eager"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <PawPrint aria-hidden="true" className="absolute right-[27%] top-10 hidden lg:block w-14 h-14 rotate-12 text-leaf/40 fill-leaf/40" />
        <PawPrint aria-hidden="true" className="absolute right-6 bottom-24 hidden lg:block w-10 h-10 -rotate-12 text-leaf/40 fill-leaf/40" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-20 lg:py-20 lg:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
          <div className="lg:col-start-5 lg:col-span-5">
            <p className="inline-flex items-center gap-2 rounded-full border border-leaf bg-leaf-soft/60 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-teal-900">
              <Scissors className="w-4 h-4" aria-hidden="true" />
              Toelettatura professionale
            </p>
            <h1
              className="mt-5 font-display font-extrabold text-teal-950 tracking-tight leading-[1.18]"
              style={{ fontSize: 'clamp(2rem, 2.85vw, 2.55rem)' }}
            >
              Benessere, cura <br className="hidden xl:block" />
              e stile per il tuo <br className="hidden xl:block" />
              <span className="box-decoration-clone rounded-lg bg-leaf/60 px-2">
                amico a quattro zampe.
              </span>
            </h1>
            <p className="mt-5 text-lg text-slate-700 max-w-sm">
              Servizi su misura per cani e gatti, nel cuore di Catania.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Link
                to="/prenota"
                className="min-h-[52px] inline-flex items-center gap-2.5 rounded-full bg-teal-900 hover:bg-teal-700 px-7 text-white font-bold transition-colors"
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                Prenota ora
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link to="/galleria" className="inline-flex items-center gap-3 text-sm font-bold text-teal-950">
                <span className="w-11 h-11 rounded-full border-2 border-teal-950 flex items-center justify-center">
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                </span>
                <span className="underline underline-offset-4">Scopri il nostro lavoro</span>
              </Link>
            </div>
          </div>

          <ul className="lg:col-span-3 space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, style }) => (
              <li key={title}>
                <Link
                  to="/servizi"
                  className={`group flex items-center gap-4 rounded-3xl px-5 py-5 shadow-lg shadow-teal-950/10 transition-transform hover:scale-[1.03] ${style}`}
                >
                  <Icon className="w-11 h-11 shrink-0 text-teal-900" strokeWidth={1.5} aria-hidden="true" />
                  <span className="flex-1 text-lg font-extrabold leading-tight text-teal-950">{title}</span>
                  <span className="w-8 h-8 shrink-0 rounded-full bg-white flex items-center justify-center text-teal-950 shadow-sm">
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 2. Floating figures bar */}
      <div className="relative z-10 -mt-12 max-w-4xl mx-auto px-4">
        <dl className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1.5fr] divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-[2rem] sm:rounded-full bg-white px-6 sm:px-8 py-2 sm:py-5 shadow-xl shadow-teal-950/10">
          {STATS.map(({ icon: Icon, value, label }) => (
            <div key={label} className="flex items-center sm:justify-center gap-3 py-3 sm:py-0">
              <Icon className="w-8 h-8 text-teal-700" strokeWidth={1.6} aria-hidden="true" />
              <div className="flex flex-col-reverse">
                <dt className="text-xs text-slate-600">{label}</dt>
                <dd className="text-lg font-extrabold text-teal-950 leading-tight">{value}</dd>
              </div>
            </div>
          ))}
          <div className="flex items-center sm:justify-center gap-3 py-3 sm:py-0 sm:pl-4">
            <MapPin className="w-8 h-8 shrink-0 text-teal-700" strokeWidth={1.6} aria-hidden="true" />
            <div className="flex flex-col-reverse">
              <dt className="text-xs text-slate-600">{businessInfo.address}</dt>
              <dd className="text-lg font-extrabold text-teal-950 leading-tight">Catania</dd>
            </div>
          </div>
        </dl>
      </div>

      {/* 3. "Why us" band with wave edge and cat photo */}
      <section className="relative -mt-8">
        <svg aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none" className="block w-full h-16 sm:h-24 text-teal-900">
          <path fill="currentColor" d="M0 18C240 96 470 92 760 56S1220 6 1440 34V90H0Z" />
        </svg>
        <div className="relative bg-teal-900 -mt-px">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-12 lg:pr-[320px] flex flex-col lg:flex-row lg:items-center gap-8">
            <h2 className="font-script text-4xl sm:text-5xl font-bold leading-[0.95] text-white -rotate-3 lg:w-48 shrink-0">
              Perché <br className="hidden lg:block" />
              sceglierci?
              <ArrowRight className="inline-block ml-2 w-8 h-8 text-leaf" aria-hidden="true" />
            </h2>
            <ul className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {REASONS.map(({ icon: Icon, title }) => (
                <li key={title} className="flex items-center gap-3 rounded-2xl border border-leaf/50 bg-white/5 px-4 py-4">
                  <Icon className="w-9 h-9 shrink-0 text-leaf" strokeWidth={1.5} aria-hidden="true" />
                  <span className="text-sm font-bold leading-snug text-white">{title}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="h-64 lg:absolute lg:right-0 lg:bottom-0 lg:h-[150%] lg:w-[290px] overflow-hidden lg:rounded-tl-[10rem]">
            <SafeImage
              src={HOME_CAT_IMAGE_PATH}
              alt="Gatto grigio durante la spazzolatura"
              className="w-full h-full object-cover object-[68%_50%]"
            />
          </div>
        </div>
      </section>

      {/* 4. Services as an index list */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28 space-y-4">
            <h2 className="text-4xl font-extrabold text-teal-950 tracking-tight">I nostri servizi</h2>
            <p className="text-slate-600 max-w-xs">
              Trattamenti pensati per il benessere di cani di ogni taglia e gatti.
            </p>
            <Link
              to="/servizi"
              className="inline-flex items-center gap-1.5 font-bold text-teal-700 hover:underline underline-offset-4"
            >
              Vedi tutti i servizi
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <ul className="lg:col-span-8 space-y-3">
          {highlightedServices.map((service, idx) => (
            <li key={service.id}>
              <Link
                to={`/prenota?service=${service.id}`}
                className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 sm:gap-6 rounded-3xl bg-white p-5 sm:p-6 hover:bg-leaf-soft transition-colors"
              >
                <span className="w-12 h-12 rounded-full bg-leaf-soft group-hover:bg-white flex items-center justify-center font-extrabold text-teal-900 tabular-nums">
                  {idx + 1}
                </span>
                <span>
                  <span className="block text-lg font-extrabold text-teal-950">{service.name}</span>
                  <span className="block text-sm text-slate-600 leading-relaxed mt-1">
                    {service.description}
                  </span>
                  <span className="block text-xs font-bold text-teal-700 mt-2 tabular-nums">
                    {formatDurationIT(service.duration_minutes)} ·{' '}
                    {service.price_from !== null
                      ? `Da ${formatCurrencyIT(service.price_from)}`
                      : 'Prezzo su richiesta'}
                  </span>
                </span>
                <span className="w-11 h-11 rounded-full bg-teal-900 text-white flex items-center justify-center">
                  <ArrowUpRight className="w-5 h-5" aria-hidden="true" />
                  <span className="sr-only">Prenota</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 5. Gallery mosaic */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20 sm:pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <h2 className="text-4xl font-extrabold text-teal-950 tracking-tight">Dal nostro salone</h2>
          <Link
            to="/galleria"
            className="inline-flex items-center gap-1.5 font-bold text-teal-700 hover:underline underline-offset-4"
          >
            Apri tutta la galleria
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 auto-rows-[150px] sm:auto-rows-[230px] gap-3 sm:gap-4">
          {galleryPreview.map((img, idx) => (
            <Link
              key={img.id}
              to="/galleria"
              className={`group block rounded-3xl overflow-hidden bg-slate-100 ${MOSAIC[idx]}`}
            >
              <SafeImage
                src={img.url}
                alt={img.caption || 'Foto toelettatura Animal World Catania'}
                className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* 6. Visit us: photo, hours and map */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 rounded-[2rem] overflow-hidden bg-white">
          <div className="min-h-[260px]">
            <SafeImage
              src={ABOUT_IMAGE_PATH}
              alt="Interno del salone e area accessori di Animal World Catania"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-12">
            <h2 className="text-3xl font-extrabold text-teal-950">Orari e sede</h2>
            <p className="text-slate-600 mt-2 mb-6">{businessInfo.address}</p>
            <dl className="text-sm">
              {groupedHours.map((row) => (
                <div key={row.weekday} className="flex justify-between gap-4 border-t border-slate-200 py-2.5">
                  <dt className="font-semibold text-slate-800">{row.label}</dt>
                  <dd
                    className={`tabular-nums text-right ${
                      row.ranges.length === 0 ? 'text-slate-500' : 'text-slate-900'
                    }`}
                  >
                    {row.formatted}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <iframe
            title="Mappa Animal World Catania - Via Gesualdo Manzella Frontini 6"
            src="https://maps.google.com/maps?q=Via+Gesualdo+Manzella+Frontini+6,+95122+Catania&output=embed"
            className="lg:col-span-2 w-full h-80 border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </div>
  );
}
