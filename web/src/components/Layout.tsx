import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { RESET_PASSWORD_PATH, useAuth } from '../auth/AuthContext';

const TABS: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Monitoramento de Leituras', subtitle: 'Visão Geral - Estatísticas da sua biblioteca' },
  '/livros': { title: 'Meus Livros', subtitle: 'Todos os livros da sua biblioteca' },
  '/autores': { title: 'Análise de Autores', subtitle: 'Autores - Produtividade e Avaliações' },
  '/estante': { title: 'Minha Estante', subtitle: 'Sua coleção de livros' },
};

function navClass({ isActive }: { isActive: boolean }) {
  return isActive ? 'active' : undefined;
}

export default function Layout() {
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const tab = TABS[pathname] ?? TABS['/'];
  const initials = (user?.email ?? '').slice(0, 2).toUpperCase();

  return (
    <div className="dashboard-container">
      <aside className={`sidebar${collapsed ? ' collapsed' : ''}`}>
        <button
          type="button"
          className="btn-sidebar-toggle"
          title={collapsed ? 'Expandir menu' : 'Recolher menu'}
          onClick={() => setCollapsed((c) => !c)}
        >
          {collapsed ? '»' : '«'}
        </button>
        <div className="logo">
          <span className="logo-icon">B</span>
          <h2>BookDash</h2>
        </div>
        <nav>
          <NavLink to="/" end className={navClass}>Visão Geral</NavLink>
          <NavLink to="/livros" className={navClass}>Livros</NavLink>
          <NavLink to="/autores" className={navClass}>Autores</NavLink>
          <NavLink to="/estante" className={navClass}>Estante</NavLink>
        </nav>
      </aside>

      <main className="main-content">
        <header className="header">
          <div>
            <h1>{tab.title}</h1>
            <p className="subtitle">{tab.subtitle}</p>
          </div>
          <div className="header-right">
            <span className="user-profile" title={user?.email ?? ''}>{initials}</span>
            <NavLink to={RESET_PASSWORD_PATH} className="btn-logout" title="Alterar senha">
              Senha
            </NavLink>
            <button type="button" className="btn-logout" title="Sair" onClick={() => void signOut()}>
              Sair
            </button>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}
