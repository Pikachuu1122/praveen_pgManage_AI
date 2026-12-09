import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Loader2, Crown, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AuthLayout from './AuthLayout';

const DEMO = [
  { label: 'Owner demo', icon: Crown, email: 'owner@smartpg.com', password: 'owner123' },
  { label: 'Resident demo', icon: User, email: 'priya@test.com', password: 'tenant123' }
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const doLogin = async (e, creds) => {
    e?.preventDefault();
    const em = creds?.email ?? email;
    const pw = creds?.password ?? password;
    if (!em || !pw) return setError('Please enter your email and password.');
    setBusy(true);
    setError('');
    try {
      const user = await login(em, pw);
      const from = location.state?.from;
      navigate(from && from !== '/' ? from : user.role === 'owner' ? '/owner-dashboard' : '/tenant-dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage your PG or your stay."
      footer={<>New resident? <Link to="/register" className="bold">Create your account</Link></>}
    >
      <form className="stack" onSubmit={doLogin}>
        <label className="field">
          <span className="label">Email</span>
          <div className="input-group">
            <Mail size={16} />
            <input className="input" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} autoFocus />
          </div>
        </label>
        <label className="field">
          <span className="label">Password</span>
          <div className="input-group">
            <Lock size={16} />
            <input className="input" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} style={{ paddingRight: 42 }} />
            <button type="button" className="btn btn-ghost btn-icon btn-sm" style={{ position: 'absolute', right: 4 }} onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        {error && <div className="callout callout-danger small">{error}</div>}

        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>
          {busy && <Loader2 size={18} className="spin" />} Sign in
        </button>
      </form>

      <div className="stack-sm">
        <div className="row small faint" style={{ gap: 10 }}>
          <span className="divider grow" /> or continue with <span className="divider grow" />
        </div>
        <a
          href={`${import.meta.env.VITE_BACKEND_URL || 'https://pg-manager-backend-j1i0.onrender.com'}/api/auth/google`}
          className="btn btn-secondary btn-lg btn-block"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#fff', color: '#333', border: '1px solid #ccc' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
          Sign in with Google
        </a>
      </div>

      <div className="stack-sm" style={{ marginTop: 16 }}>
        <div className="row small faint" style={{ gap: 10 }}>
          <span className="divider grow" /> or try a demo account <span className="divider grow" />
        </div>
        <div className="grid-2" style={{ gap: 10 }}>
          {DEMO.map(d => (
            <button key={d.email} className="btn btn-secondary" disabled={busy} onClick={() => { setEmail(d.email); setPassword(d.password); doLogin(null, d); }}>
              <d.icon size={16} /> {d.label}
            </button>
          ))}
        </div>
      </div>
    </AuthLayout>
  );
}
