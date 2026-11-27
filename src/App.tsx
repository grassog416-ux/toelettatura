import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { PublicLayout } from './components/PublicLayout';
import { HomePage } from './pages/HomePage';
import { ServicesPage } from './pages/ServicesPage';
import { BookingPage } from './pages/BookingPage';
import { GalleryPage } from './pages/GalleryPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { CookiePolicyPage, PrivacyPolicyPage } from './pages/LegalPages';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminBookingsPage } from './pages/admin/AdminBookingsPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminInventoryPage } from './pages/admin/AdminInventoryPage';
import { AdminServicesHoursPage } from './pages/admin/AdminServicesHoursPage';
import { AdminGalleryPage } from './pages/admin/AdminGalleryPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
      <h1 className="font-display text-3xl font-extrabold text-slate-900">Pagina non trovata</h1>
      <p className="text-slate-600 text-sm">
        L’indirizzo richiesto non è disponibile. Torna alla pagina principale di Animal World Catania.
      </p>
      <Link
        to="/"
        className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-teal-700 text-white text-sm font-semibold"
      >
        Torna alla home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route
            path="/"
            element={
              <PublicLayout>
                <HomePage />
              </PublicLayout>
            }
          />
          <Route
            path="/servizi"
            element={
              <PublicLayout>
                <ServicesPage />
              </PublicLayout>
            }
          />
          <Route
            path="/prenota"
            element={
              <PublicLayout>
                <BookingPage />
              </PublicLayout>
            }
          />
          <Route
            path="/galleria"
            element={
              <PublicLayout>
                <GalleryPage />
              </PublicLayout>
            }
          />
          <Route
            path="/chi-siamo"
            element={
              <PublicLayout>
                <AboutPage />
              </PublicLayout>
            }
          />
          <Route
            path="/contatti"
            element={
              <PublicLayout>
                <ContactPage />
              </PublicLayout>
            }
          />
          <Route
            path="/privacy-policy"
            element={
              <PublicLayout>
                <PrivacyPolicyPage />
              </PublicLayout>
            }
          />
          <Route
            path="/cookie-policy"
            element={
              <PublicLayout>
                <CookiePolicyPage />
              </PublicLayout>
            }
          />

          {/* Admin Login */}
          <Route path="/area-riservata" element={<AdminLoginPage />} />

          {/* Protected Private Admin Area */}
          <Route
            path="/admin"
            element={
              <AdminLayout>
                <AdminDashboardPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/prenotazioni"
            element={
              <AdminLayout>
                <AdminBookingsPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/clienti"
            element={
              <AdminLayout>
                <AdminCustomersPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/inventario"
            element={
              <AdminLayout>
                <AdminInventoryPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/servizi-orari"
            element={
              <AdminLayout>
                <AdminServicesHoursPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/galleria"
            element={
              <AdminLayout>
                <AdminGalleryPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/impostazioni"
            element={
              <AdminLayout>
                <AdminSettingsPage />
              </AdminLayout>
            }
          />

          {/* 404 */}
          <Route
            path="*"
            element={
              <PublicLayout>
                <NotFoundPage />
              </PublicLayout>
            }
          />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
