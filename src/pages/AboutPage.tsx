import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ABOUT_IMAGE_PATH } from '../lib/constants';
import { buildTelHref } from '../lib/formatters';
import { SafeImage } from '../components/SafeImage';

export function AboutPage() {
  const { aboutContent, businessInfo } = useApp();

  return (
    <div className="pb-16 sm:pb-24">
      <div className="h-[280px] sm:h-[460px] bg-slate-100">
        <SafeImage
          src={ABOUT_IMAGE_PATH}
          alt="Salone Animal World a Catania"
          loading="eager"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Story sheet overlapping the photo */}
      <div className="relative -mt-20 sm:-mt-28 px-4">
        <article className="max-w-3xl mx-auto rounded-[2rem] bg-white px-6 sm:px-14 py-10 sm:py-14 shadow-xl shadow-teal-950/10">
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-teal-950 tracking-tight mb-6">
            {aboutContent.title || 'Chi siamo'}
          </h1>
          <p className="text-lg sm:text-xl text-slate-700 leading-relaxed whitespace-pre-line">
            {aboutContent.body}
          </p>
        </article>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 mt-14 space-y-12">
        <section className="border-l-4 border-leaf pl-6">
          <h2 className="font-display text-2xl font-extrabold text-slate-900 mb-2">
            Il nostro team
          </h2>
          <p className="text-slate-600 leading-relaxed">
            {aboutContent.team_note ||
              'Spazio dedicato alla presentazione dello staff e alle foto del team, personalizzabile dal pannello di amministrazione.'}
          </p>
        </section>

        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-t border-teal-950/15 pt-10">
          <div className="text-sm text-slate-600 space-y-1">
            <p>{businessInfo.address}</p>
            <a
              href={buildTelHref(businessInfo.phone)}
              className="font-display text-2xl font-extrabold text-teal-900 tabular-nums"
            >
              {businessInfo.phone}
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link
              to="/prenota"
              className="min-h-[48px] inline-flex items-center gap-2 px-6 rounded-full bg-teal-900 hover:bg-teal-700 text-white font-semibold text-sm"
            >
              Prenota un appuntamento
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link to="/servizi" className="text-sm font-semibold text-teal-900 underline underline-offset-4">
              Scopri i servizi
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
