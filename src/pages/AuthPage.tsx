import { useState, type FormEvent } from 'react';
import { api } from '../api';
import { saveAuth } from '../storage';
import type { User } from '../types';
import { ErrorBox } from '../components/Notice';

export function AuthPage({ onSignedIn }: { onSignedIn: (u: User) => void }) {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = mode === 'up' ? await api.signup(name, email, password) : await api.login(email, password);
      saveAuth(r.token, r.user);
      onSignedIn(r.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="cover">
        <div className="wrap">
          <div className="brand big"><img src="/favicon.svg" alt="" width="46" height="46" /><span>MedScribe <b>AI</b></span></div>
          <p className="tagline">Ward rounds in. Clear notes out.</p>
        </div>
      </header>
      <main className="wrap auth-form">
        <form className="card" onSubmit={submit} noValidate>
          <h1>{mode === 'in' ? 'Sign in' : 'Create your account'}</h1>
          {mode === 'up' && (
            <div className="field">
              <label htmlFor="name">Your name</label>
              <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="password">Password {mode === 'up' && '(at least 8 characters)'}</label>
            <input id="password" type="password" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && <ErrorBox message={error} />}
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Please wait...' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
          <p className="switch-line">
            {mode === 'in' ? 'New here? ' : 'Already have an account? '}
            <button type="button" className="linkish" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(''); }}>
              {mode === 'in' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </form>
        <p className="muted center small mono">Demo only. Use fake details.<br />New accounts start with made-up patients.</p>
      </main>
    </>
  );
}
