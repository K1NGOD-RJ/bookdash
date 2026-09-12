import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function Login() {
  const { user, signIn, sendPasswordReset } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) setError(error);
    else navigate('/', { replace: true });
  }

  async function onForgot() {
    if (!email.trim()) {
      setError('Digite seu e-mail primeiro para receber o link de redefinição.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    const { error } = await sendPasswordReset(email.trim());
    setBusy(false);
    if (error) setError(error);
    else setNotice('Link de redefinição enviado. Verifique seu e-mail.');
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <span className="logo-icon">B</span>
          <span className="auth-brand">BookDash</span>
        </div>
        <h2>Entrar na sua conta</h2>
        {error && <div className="auth-error">{error}</div>}
        {notice && <div className="auth-notice">{notice}</div>}
        <form onSubmit={onSubmit}>
          <div className="auth-field">
            <label htmlFor="email">E-mail</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="Seu e-mail" autoComplete="email" required autoFocus />
          </div>
          <div className="auth-field">
            <label htmlFor="password">Senha</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="Sua senha" autoComplete="current-password" required />
          </div>
          <button type="submit" className="btn-auth" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        </form>
        <p className="auth-link">
          <button type="button" className="btn-link" disabled={busy} onClick={() => void onForgot()}>
            Esqueci minha senha
          </button>
        </p>
        <p className="auth-link">Não tem conta? <Link to="/register">Criar conta</Link></p>
      </div>
    </div>
  );
}
