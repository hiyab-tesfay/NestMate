import { useState, type FormEvent } from 'react';
import { signIn, type Account } from '../../services/authService';

export default function AuthPanel({ onAuth }: { onAuth: (account: Account) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try { onAuth(await signIn(mode, { name, email, password })); }
    catch (err) { setError(err instanceof Error ? err.message : 'Sign in failed'); }
    finally { setBusy(false); }
  }

  return <div className="min-h-screen bg-stone-100 flex items-center justify-center p-4">
    <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white shadow p-7 space-y-4">
      <h1 className="text-2xl font-bold text-orange-600">nestmate</h1>
      <p className="text-sm text-stone-600">{mode === 'login' ? 'Sign in to search and message' : 'Create an account'}</p>
      {mode === 'register' && <input required maxLength={100} value={name} onChange={e => setName(e.target.value)} placeholder="Your name" className="w-full p-3 rounded-lg border" />}
      <input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="w-full p-3 rounded-lg border" />
      <input required type="password" minLength={mode === 'register' ? 12 : undefined} value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="w-full p-3 rounded-lg border" />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="w-full bg-orange-600 text-white rounded-lg p-3 disabled:opacity-50">{busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
      <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }} className="w-full text-sm text-orange-700">{mode === 'login' ? 'Create an account' : 'Already have an account? Sign in'}</button>
    </form>
  </div>;
}
