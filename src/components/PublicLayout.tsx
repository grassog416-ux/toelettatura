import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Calendar, Menu, Phone, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildTelHref,
  buildWhatsAppHref,
  groupBusinessHoursByWeekday,
  isSafeHttpUrl,
} from '../lib/formatters';
import { BrandLogo } from './BrandLogo';

const NAV_ITEMS = [
  { to: '/servizi', label: 'Servizi' },
  { to: '/galleria', label: 'Galleria' },
  { to: '/chi-siamo', label: 'Chi siamo' },
  { to: '/contatti', label: 'Contatti' },
];

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { businessInfo, businessHours } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const groupedHours = groupBusinessHoursByWeekday(businessHours);

  const hasSocials = Boolean(
    (businessInfo.instagram_url && isSafeHttpUrl(businessInfo.instagram_url)) ||
      (businessInfo.tiktok_url && isSafeHttpUrl(businessInfo.tiktok_url)) ||
      (businessInfo.facebook_url && isSafeHttpUrl(businessInfo.facebook_url))
  );

  const isBookingPage = location.pathname === '/prenota';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFB] text-slate-900">
      {/* Header: strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-lg"
            onClick={() => setMobileMenuOpen(false)}
          >
            <BrandLogo name={businessInfo.name} logoUrl={businessInfo.logo_url} />
          </Link>

          {/* Zone 2: 4 single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-700" aria-label="Navigazione principale">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 py-1 transition-colors hover:text-teal-800 border-b-2 ${
                    isActive
                      ? 'text-teal-800 border-teal-700 font-semibold'
                      : 'border-transparent'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: 1 primary CTA on desktop + menu toggle on mobile */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/prenota"
              className="hidden sm:inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#C2410C]"
            >
              Prenota ora
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Chiudi menu' : 'Apri menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            className="md:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-1"
            aria-label="Menu mobile"
          >
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-3 rounded-xl text-base font-medium text-slate-800 hover:bg-teal-50 hover:text-teal-800"
            >
              Home
            </Link>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-3 rounded-xl text-base font-medium text-slate-800 hover:bg-teal-50 hover:text-teal-800"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2">
              <Link
                to="/prenota"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#C2410C] text-white font-semibold text-base"
              >
                <Calendar className="w-4 h-4" />
                Prenota ora
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-200 border-t border-slate-800 pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Column 1: Brand & Address */}
          <div className="space-y-4">
            <div className="font-display text-xl font-extrabold text-white tracking-tight">
              {businessInfo.name}
            </div>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xs">
              Toelettatura per cani e gatti, accessori e alimenti per animali domestici a Catania.
            </p>
            <div className="space-y-1.5 text-sm text-slate-300">
              <p>{businessInfo.address}</p>
              <p>
                Telefono:{' '}
                <a
                  href={buildTelHref(businessInfo.phone)}
                  className="text-teal-300 hover:text-teal-200 font-medium underline underline-offset-4"
                >
                  {businessInfo.phone}
                </a>
              </p>
              {businessInfo.whatsapp && (
                <p>
                  WhatsApp:{' '}
                  <a
                    href={buildWhatsAppHref(businessInfo.whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-teal-300 hover:text-teal-200 font-medium underline underline-offset-4"
                  >
                    Scrivici su WhatsApp
                  </a>
                </p>
              )}
              {businessInfo.email && (
                <p>
                  Email:{' '}
                  <a
                    href={`mailto:${businessInfo.email}`}
                    className="text-teal-300 hover:text-teal-200 underline underline-offset-4"
                  >
                    {businessInfo.email}
                  </a>
                </p>
              )}
            </div>
            {hasSocials && (
              <div className="flex items-center gap-4 pt-2 text-sm">
                {businessInfo.instagram_url && isSafeHttpUrl(businessInfo.instagram_url) && (
                  <a
                    href={businessInfo.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-300 hover:text-white underline underline-offset-4"
                  >
                    Instagram
                  </a>
                )}
                {businessInfo.facebook_url && isSafeHttpUrl(businessInfo.facebook_url) && (
                  <a
                    href={businessInfo.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-300 hover:text-white underline underline-offset-4"
                  >
                    Facebook
                  </a>
                )}
                {businessInfo.tiktok_url && isSafeHttpUrl(businessInfo.tiktok_url) && (
                  <a
                    href={businessInfo.tiktok_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-300 hover:text-white underline underline-offset-4"
                  >
                    TikTok
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Column 2: Opening Hours */}
          <div>
            <h3 className="font-display text-sm font-bold text-white mb-4">Orari di apertura</h3>
            <dl className="space-y-2 text-sm">
              {groupedHours.map((row) => (
                <div key={row.weekday} className="flex justify-between gap-4 border-b border-slate-800/80 pb-1.5">
                  <dt className="text-slate-300">{row.label}</dt>
                  <dd className="text-slate-100 tabular-nums text-right">{row.formatted}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Column 3: Navigation & Legal */}
          <div className="space-y-4">
            <h3 className="font-display text-sm font-bold text-white">Collegamenti utili</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/prenota" className="hover:text-white transition-colors">
                  Prenota un appuntamento
                </Link>
              </li>
              <li>
                <Link to="/servizi" className="hover:text-white transition-colors">
                  Servizi di toelettatura
                </Link>
              </li>
              <li>
                <Link to="/galleria" className="hover:text-white transition-colors">
                  Galleria foto
                </Link>
              </li>
              <li>
                <Link to="/chi-siamo" className="hover:text-white transition-colors">
                  Chi siamo
                </Link>
              </li>
              <li>
                <Link to="/contatti" className="hover:text-white transition-colors">
                  Contatti e mappa
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} {businessInfo.name} · Catania</p>
            <div className="flex flex-wrap items-center gap-5">
              <Link to="/privacy-policy" className="hover:text-slate-200">
                Privacy Policy
              </Link>
              <Link to="/cookie-policy" className="hover:text-slate-200">
                Cookie Policy
              </Link>
              <Link to="/area-riservata" className="hover:text-slate-200">
                Area riservata
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom CTA Bar (compact <= 15% mobile viewport) */}
      {!isBookingPage && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2">
          <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto">
            <Link
              to="/prenota"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#C2410C] text-white font-semibold text-sm whitespace-nowrap"
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              Prenota
            </Link>
            <a
              href={buildTelHref(businessInfo.phone)}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 text-white font-semibold text-sm whitespace-nowrap"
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
