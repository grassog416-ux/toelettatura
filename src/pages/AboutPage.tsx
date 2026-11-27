import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Phone, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ABOUT_IMAGE_PATH } from '../lib/constants';
import { buildTelHref } from '../lib/formatters';
import { SafeImage } from '../components/SafeImage';

export function AboutPage() {
  const { aboutContent, businessInfo } = useApp();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            {aboutContent.title || 'Chi siamo'}
          </h1>
          <p className="text-base text-slate-700 leading-relaxed whitespace-pre-line">
            {aboutContent.body}
          </p>
          <div className="pt-2 space-y-2 text-sm text-slate-600">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{businessInfo.address}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <a href={buildTelHref(businessInfo.phone)} className="font-semibold text-teal-800 hover:underline">
                {businessInfo.phone}
              </a>
            </div>
          </div>

          <div className="pt-3 flex flex-wrap gap-3">
            <Link
              to="/prenota"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold text-sm transition-colors"
            >
              Prenota un appuntamento
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/servizi"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm transition-colors"
            >
              Scopri i servizi
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
            <SafeImage
              src={ABOUT_IMAGE_PATH}
              alt="Salone Animal World a Catania"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Team Section Placeholder (editable from Admin without inventing staff names) */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900">Il nostro team</h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
          {aboutContent.team_note ||
            'Spazio dedicato alla presentazione dello staff e alle foto del team, personalizzabile dal pannello di amministrazione.'}
        </p>
      </section>
    </div>
  );
}
