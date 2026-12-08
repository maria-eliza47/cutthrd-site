'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, ShieldCheck, X } from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
import { ModalDialog } from './ModalDialog';

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    supabaseStatus,
    signIn,
    signUp,
    loginAsDemoAdmin,
  } = useStore();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoading(true);
    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (!res.ok) setError(res.error);
      } else {
        if (name.trim().length < 2) {
          setError('Te rugăm să introduci numele complet.');
          return;
        }
        if (password.length < 6) {
          setError('Parola trebuie să aibă cel puțin 6 caractere.');
          return;
        }
        const res = await signUp(name, email, password);
        if (!res.ok) {
          setError(res.error);
        } else if (res.needsEmailConfirmation) {
          setInfoMessage(
            'Cont creat! Verifică emailul (inclusiv Spam) pentru link-ul de confirmare, apoi apasă Login.'
          );
          setMode('signin');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalDialog
      open={authModalOpen}
      onClose={() => setAuthModalOpen(false)}
      labelledBy="auth-modal-title"
      variant="center"
    >
      <div className="flex items-center justify-between border-b border-[#262626] px-6 py-4">
        <h1
          id="auth-modal-title"
          className="font-mono text-sm font-bold uppercase tracking-widest text-[#f2f0eb]"
        >
          {mode === 'signin' ? 'Conectare CUTTHRD' : 'Creează cont CUTTHRD'}
        </h1>
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          aria-label="Închide fereastra de autentificare"
          className="flex h-9 w-9 items-center justify-center border border-[#262626] text-[#f2f0eb] hover:border-[#f2f0eb]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-6">
        {/* Mode switcher */}
        <div className="mb-5 grid grid-cols-2 border border-[#262626] bg-[#080808]">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError(null);
            }}
            className={`min-h-11 font-mono text-xs font-semibold uppercase tracking-widest transition-colors ${
              mode === 'signin'
                ? 'bg-[#f2f0eb] text-[#080808]'
                : 'text-[#9ca3af] hover:text-[#f2f0eb]'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
              setInfoMessage(null);
            }}
            className={`min-h-11 font-mono text-xs font-semibold uppercase tracking-widest transition-colors ${
              mode === 'signup'
                ? 'bg-[#f2f0eb] text-[#080808]'
                : 'text-[#9ca3af] hover:text-[#f2f0eb]'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-fullname"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[#d1d5db]"
              >
                Nume complet <span aria-hidden="true">*</span>
              </label>
              <input
                id="auth-fullname"
                name="fullname"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ex. Alexia Popescu"
                className="min-h-12 w-full border border-[#303030] bg-[#080808] px-3.5 text-[#f2f0eb] placeholder:text-[#525252]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[#d1d5db]"
            >
              Email <span aria-hidden="true">*</span>
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nume@exemplu.ro"
              className="min-h-12 w-full border border-[#303030] bg-[#080808] px-3.5 text-[#f2f0eb] placeholder:text-[#525252]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="auth-password"
                className="font-mono text-xs uppercase tracking-wider text-[#d1d5db]"
              >
                Parolă <span aria-hidden="true">*</span>
              </label>
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Ascunde parola' : 'Arată parola'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase text-[#9ca3af] hover:text-[#f2f0eb]"
              >
                {showPassword ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> Ascunde
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Arată
                  </>
                )}
              </button>
            </div>
            <input
              id="auth-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              enterKeyHint="done"
              minLength={6}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minim 6 caractere"
              className="min-h-12 w-full border border-[#303030] bg-[#080808] px-3.5 text-[#f2f0eb] placeholder:text-[#525252]"
            />
          </div>

          {infoMessage && (
            <p
              role="status"
              className="border border-emerald-500/40 bg-emerald-950/30 px-3 py-2 font-mono text-xs text-emerald-300"
            >
              {infoMessage}
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="border border-[#ef4444]/50 bg-[#ef4444]/10 px-3 py-2 font-mono text-xs text-[#fca5a5]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="min-h-12 w-full border border-[#f2f0eb] bg-[#f2f0eb] font-mono text-xs font-bold uppercase tracking-widest text-[#080808] transition-colors hover:bg-transparent hover:text-[#f2f0eb] disabled:opacity-60"
          >
            {loading
              ? 'Se procesează...'
              : mode === 'signin'
                ? 'Intră în cont'
                : 'Creează cont'}
          </button>
        </form>

        {supabaseStatus === 'connected' ? (
          <p className="mt-5 border-t border-[#242424] pt-4 text-center font-mono text-[11px] uppercase tracking-wider text-[#9ca3af]">
            Autentificare securizată prin Supabase Auth
          </p>
        ) : (
          <div className="mt-6 border-t border-[#242424] pt-4">
            <div className="mb-2.5 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#9ca3af]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#f2f0eb]" aria-hidden="true" />
              <span>Acces Admin Echipă (Demo local)</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => loginAsDemoAdmin('alina')}
                className="min-h-10 border border-[#333333] bg-[#141414] px-3 font-mono text-[11px] uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
              >
                Intră ca Alina
              </button>
              <button
                type="button"
                onClick={() => loginAsDemoAdmin('maria')}
                className="min-h-10 border border-[#333333] bg-[#141414] px-3 font-mono text-[11px] uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
              >
                Intră ca Maria
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
