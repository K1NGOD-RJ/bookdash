import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

// Supabase rejects anything shorter by default; Register.tsx uses the same bound.
const MIN_LEN = 6;

/** Set a new password. Serves two entry points:
 *  - a recovery link from e-mail (supabase-js turns the token in the URL into a
 *    session on client init, so the user arrives here already authenticated);
 *  - a normally logged-in user who just wants to change their password.
 *  Both cases only need an active session, so the page treats them the same. */
export default function ResetPassword() {
  const { user, loading, updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < MIN_LEN) {
      setError(`A senha precisa ter no mínimo ${MIN_LEN} caracteres.`);
      return;
    }
    if (password !== confirm) {
      setError('As senhas não coincidem.');
      return;
    }
    setBusy(true);
    setError(null);
    const { error } = await updatePassword(password);
    setBusy(false);
    if (error) setError(error);
    else setDone(true);
  }

  // The recovery token is consumed asynchronously on startup, so wait for
  // AuthContext to settle before concluding there is no session.
  if (loading) return <div className="loading-screen">Carregando…</div>;

  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-logo">
            <span className="logo-icon">B</span>
            <span className="auth-brand">BookDash</span>
          </div>
          <h2>Link inválido ou expirado</h2>
          <div className="auth-error">
            Este link de redefinição não é mais válido. Peça um novo na tela de login.
          </div>
          <p className="auth-link"><Link to="/login">Voltar para o login</Link></p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <span className="logo-icon">B</span>
          <span className="auth-brand">BookDash</span>
        </div>
        <h2>Definir nova senha</h2>
        {done ? (
          <>
            <div className="auth-notice">Senha alterada com sucesso.</div>
            <button type="button" className="btn-auth" onClick={() => navigate('/', { replace: true })}>
              Ir para o painel
            </button>
          </>
        ) : (
          <>
            {error && <div className="auth-error">{error}</div>}
            <form onSubmit={onSubmit}>
              <div className="auth-field">
                <label htmlFor="password">Nova senha</label>
                <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder={`Mínimo ${MIN_LEN} caracteres`} autoComplete="new-password"
                  minLength={MIN_LEN} required autoFocus />
              </div>
              <div className="auth-field">
                <label htmlFor="confirm">Confirmar nova senha</label>
                <input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repita a nova senha" autoComplete="new-password"
                  minLength={MIN_LEN} required />
              </div>
              <button type="submit" className="btn-auth" disabled={busy}>
                {busy ? 'Salvando…' : 'Salvar nova senha'}
              </button>
            </form>
            <p className="auth-link"><Link to="/">Cancelar</Link></p>
          </>
        )}
      </div>
    </div>
  );
}
