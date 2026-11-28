import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Calendar, Menu, Phone, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildTelHref,
  buildWhatsAppHref,
  formatTodayOpening,
  groupBusinessHoursByWeekday,
  isSafeHttpUrl,
} from '../lib/formatters';
import { BrandLogo } from './BrandLogo';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/servizi', label: 'Servizi' },
  { to: '/galleria', label: 'Galleria' },
  { to: '/chi-siamo', label: 'Chi siamo' },
  { to: '/contatti', label: 'Contatti' },
];

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { businessInfo, businessHours, closedDays } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const groupedHours = groupBusinessHoursByWeekday(businessHours);

  const socials = [
    { label: 'Instagram', url: businessInfo.instagram_url },
    { label: 'Facebook', url: businessInfo.facebook_url },
    { label: 'TikTok', url: businessInfo.tiktok_url },
  ].filter((s) => s.url && isSafeHttpUrl(s.url));

  const isBookingPage = location.pathname === '/prenota';

  // A single-page app keeps the scroll position between pages unless reset
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  return (
    <div className="public-theme min-h-screen flex flex-col bg-cream text-slate-900">
      <header className="sticky top-0 z-40 bg-teal-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[76px] flex items-center justify-between gap-6">
          <Link
            to="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
            onClick={() => setMobileMenuOpen(false)}
          >
            <BrandLogo name={businessInfo.name} logoUrl={businessInfo.logo_url} variant="inverted" />
          </Link>

          <nav className="hidden lg:flex items-center gap-2" aria-label="Navigazione principale">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                    isActive ? 'bg-leaf text-teal-950' : 'text-white hover:bg-white/10'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/prenota"
              className="hidden sm:inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-teal-950 whitespace-nowrap hover:bg-leaf-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              Prenota ora
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Chiudi menu' : 'Apri menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="lg:hidden border-t border-white/10 px-5 pb-5" aria-label="Menu mobile">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block border-b border-white/10 py-3.5 text-lg font-bold"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/prenota"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-4 w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-leaf text-teal-950 font-bold"
            >
              <Calendar className="w-4 h-4" />
              Prenota ora
            </Link>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-teal-950 text-white/80 pb-20 md:pb-0 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-4">
            <BrandLogo name={businessInfo.name} logoUrl={businessInfo.logo_url} variant="inverted" />
            <p className="text-sm leading-relaxed max-w-xs">
              Toelettatura per cani e gatti, accessori e alimenti per animali domestici a Catania.
            </p>
            {socials.length > 0 && (
              <div className="flex flex-wrap gap-2.5 text-sm">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-white/25 px-4 py-1.5 hover:bg-white/10"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-sm font-bold text-leaf mb-4">Orari di apertura</h3>
            <p className="text-xs mb-3 tabular-nums">{formatTodayOpening(businessHours, closedDays)}</p>
            <dl className="text-sm">
              {groupedHours.map((row) => (
                <div key={row.weekday} className="flex justify-between gap-4 border-t border-white/10 py-1.5">
                  <dt>{row.label}</dt>
                  <dd className="text-white tabular-nums text-right">{row.formatted}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="md:pl-10">
            <h3 className="text-sm font-bold text-leaf mb-4">Contatti</h3>
            <div className="space-y-2 text-sm">
              <p>{businessInfo.address}</p>
              <p>
                <a href={buildTelHref(businessInfo.phone)} className="text-lg font-bold text-white tabular-nums">
                  {businessInfo.phone}
                </a>
              </p>
              {businessInfo.whatsapp && (
                <p>
                  <a
                    href={buildWhatsAppHref(businessInfo.whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 hover:text-white"
                  >
                    Scrivici su WhatsApp
                  </a>
                </p>
              )}
              {businessInfo.email && (
                <p>
                  <a href={`mailto:${businessInfo.email}`} className="underline underline-offset-4 hover:text-white">
                    {businessInfo.email}
                  </a>
                </p>
              )}
              <p>
                <Link to="/prenota" className="underline underline-offset-4 hover:text-white">
                  Prenota un appuntamento
                </Link>
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
            <p>© {new Date().getFullYear()} {businessInfo.name} · Catania</p>
            <div className="flex flex-wrap items-center gap-5">
              <Link to="/privacy-policy" className="hover:text-white">Privacy Policy</Link>
              <Link to="/cookie-policy" className="hover:text-white">Cookie Policy</Link>
              <Link to="/area-riservata" className="hover:text-white">Area riservata</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile sticky bottom bar */}
      {!isBookingPage && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2">
          <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto">
            <Link
              to="/prenota"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-teal-900 text-white font-semibold text-sm whitespace-nowrap"
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              Prenota
            </Link>
            <a
              href={buildTelHref(businessInfo.phone)}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-leaf text-teal-950 font-semibold text-sm whitespace-nowrap"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
              Chiama
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
