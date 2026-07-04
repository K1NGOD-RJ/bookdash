import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function Register() {
  const { user, signUp } = useAuth();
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
    const { error } = await signUp(email, password);
    setBusy(false);
    if (error) {
      setError(error);
    } else {
      // If email confirmation is enabled in Supabase, there is no session yet.
      setNotice('Conta criada. Se a confirmação por e-mail estiver ativa, verifique sua caixa de entrada.');
      setTimeout(() => navigate('/', { replace: true }), 800);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <span className="logo-icon">B</span>
          <span className="auth-brand">BookDash</span>
        </div>
        <h2>Criar conta</h2>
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
              placeholder="Mínimo 6 caracteres" autoComplete="new-password" minLength={6} required />
          </div>
          <button type="submit" className="btn-auth" disabled={busy}>{busy ? 'Criando…' : 'Criar conta'}</button>
        </form>
        <p className="auth-link">Já tem conta? <Link to="/login">Entrar</Link></p>
      </div>
    </div>
  );
}
