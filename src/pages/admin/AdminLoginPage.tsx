import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock, LogIn } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { BrandLogo } from '../../components/BrandLogo';

export function AdminLoginPage() {
  const { businessInfo, adminSession, refreshAdminSession, enterLocalPreviewAdmin, logoutAdmin } =
    useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (adminSession.authenticated && adminSession.isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) return;
    setError('');
    setLoading(true);
    try {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) {
        setError('Email o password non corretti.');
        return;
      }
      await refreshAdminSession();
      navigate('/admin');
    } catch {
      setError('Errore di accesso. Riprova tra qualche istante.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBFB] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-block mb-4">
            <BrandLogo name={businessInfo.name} logoUrl={businessInfo.logo_url} />
          </Link>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Area riservata
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Accesso per titolare e staff del salone
          </p>
        </div>

        {adminSession.authenticated && !adminSession.isAdmin ? (
          <div className="bg-white rounded-2xl border border-rose-200 p-6 space-y-4 text-center">
            <p className="text-sm text-rose-800 font-medium">
              Questo account ({adminSession.email}) non è abilitato come amministratore nella
              tabella <code>admin_users</code>.
            </p>
            <button
              type="button"
              onClick={logoutAdmin}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
            >
              Esci e cambia account
            </button>
          </div>
        ) : !isSupabaseConfigured ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5">
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 space-y-2">
              <p className="font-bold">Database Supabase non ancora collegato</p>
              <p className="leading-relaxed">
                Per attivare il login reale con email e password, configura{' '}
                <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> nelle variabili
                d’ambiente ed esegui <code>supabase/schema.sql</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                enterLocalPreviewAdmin();
                navigate('/admin');
              }}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm transition-colors"
            >
              Apri anteprima gestionale locale
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleLogin}
            className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5"
          >
            <div>
              <label htmlFor="admin-email" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@esempio.it"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              {loading ? 'Accesso in corso...' : 'Accedi'}
            </button>
          </form>
        )}

        <div className="text-center">
          <Link to="/" className="text-sm font-medium text-slate-600 hover:text-teal-800">
            Torna al sito web
          </Link>
        </div>
      </div>
    </div>
  );
}
