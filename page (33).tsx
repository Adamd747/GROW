'use client';
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/client';
import { Icon, Mark } from '@/components/Icon';

function LoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>(params.get('mode') === 'signup' ? 'signup' : 'signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter a valid email address.');
    if (password.length < 8) return setError('Use a password with at least 8 characters.');
    setBusy(true);
    const supabase = supabaseBrowser();
    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding` },
      });
      setBusy(false);
      if (error) return setError(error.message);
      if (data.session) router.replace('/onboarding');
      else setSent(true);
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setError('That email and password do not match. Try again or reset your password.');
      router.replace('/dashboard');
      router.refresh();
    }
  }

  async function reset() {
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter your email above first.');
    const supabase = supabaseBrowser();
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=/settings` });
    setError('');
    setSent(true);
  }

  if (sent) {
    return (
      <div className="card raised stack auth-card">
        <div className="brand"><Mark />GROW</div>
        <h1 style={{ fontSize: 26 }}>Check your email</h1>
        <p className="muted">We sent a link to <b>{email}</b>. Open it on this device to continue.</p>
        <button className="btn" onClick={() => setSent(false)}>Back</button>
      </div>
    );
  }

  return (
    <form className="card raised stack auth-card" onSubmit={submit} noValidate>
      <Link href="/" className="brand"><Mark />GROW</Link>
      <div>
        <h1 style={{ fontSize: 28 }}>{mode === 'signup' ? 'Start your free trial' : 'Welcome back'}</h1>
        <p className="muted" style={{ marginTop: 6 }}>{mode === 'signup' ? 'Set up takes about two minutes. No card needed to look around.' : 'Sign in to your GROW workspace.'}</p>
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@yourbusiness.com" />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn primary block" disabled={busy}>
        {busy ? <span className="spin" /> : <>{mode === 'signup' ? 'Create account' : 'Sign in'} <Icon name="arrow" size={18} /></>}
      </button>
      <div className="row small">
        <button type="button" className="link" style={{ background: 'none', border: 0, padding: 0 }} onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(''); }}>
          {mode === 'signup' ? 'I already have an account' : 'Create an account'}
        </button>
        {mode === 'signin' && (
          <button type="button" className="muted" style={{ background: 'none', border: 0, padding: 0 }} onClick={reset}>Forgot password?</button>
        )}
      </div>
      <p className="tiny muted">By continuing you agree to our <Link className="link" href="/terms">terms</Link> and <Link className="link" href="/privacy">privacy policy</Link>.</p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="center-page">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
