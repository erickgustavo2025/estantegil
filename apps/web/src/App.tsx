import { Info, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from './state/useAuth';
import { AuthPage } from './features/auth/AuthPage';
import { LibraryContext, useLibrary } from './state/useLibrary';
import { Feedback } from './components/ui';
import { LibraryDialogs } from './components/LibraryDialogs';
import { CatalogPage } from './features/catalog/CatalogPage';
import { ShelfPage } from './features/shelf/ShelfPage';
import { ServicePage } from './features/service/ServicePage';
import { NoticesPage } from './features/notices/NoticesPage';
import { PeoplePage } from './features/people/PeoplePage';
export default function App() {
  const auth = useAuth();
  const model = useLibrary(auth.user);
  const { staff, page, navigate, navItems, feedback, enter } = model;
  const { user } = auth;
  if (auth.restoring)
    return (
      <div className="boot" role="status">
        Carregando…
      </div>
    );
  const banner = (
    <div className="demo-banner">
      <span>
        <Info size={15} aria-hidden="true" />
        <strong>Prévia interativa</strong>
        <span className="demo-explanation"> · Dados fictícios de demonstração.</span>
      </span>
    </div>
  );
  if (!user)
    return (
      <>
        <a className="skip-link" href="#main">
          Ir para o conteúdo
        </a>
        {banner}
        <AuthPage auth={auth} onEnter={(person) => enter(person.role)} />
      </>
    );
  return (
    <LibraryContext.Provider value={model}>
      <a className="skip-link" href="#main">
        Ir para o conteúdo
      </a>
      {banner}
      <header className="site-header">
        <div className="header-inner">
          <button
            className="brand"
            onClick={() => navigate(staff ? 'service' : 'catalog')}
            aria-label="EstanteGil, início"
          >
            <span className="brand-symbol">
              <img src="/brand/estantegil.png" alt="" />
            </span>
            <span>
              <strong>
                Estante<span>Gil</span>
              </strong>
              <small>BIBLIOTECA ESCOLAR</small>
            </span>
          </button>
          <nav className="desktop-nav" aria-label="Principal">
            {navItems.map(({ id, text, icon: Icon }) => (
              <button
                key={id}
                className={page === id ? 'selected' : ''}
                aria-current={page === id ? 'page' : undefined}
                onClick={() => navigate(id)}
              >
                <Icon size={18} aria-hidden="true" />
                {text}
              </button>
            ))}
          </nav>
          <div className="profile">
            <div className="profile-text">
              <strong>{user.name}</strong>
              <small>{user.detail}</small>
            </div>
            <span className={`avatar ${staff ? 'staff-avatar' : ''}`} aria-hidden="true">
              {staff ? <ShieldCheck size={21} /> : user.initials}
            </span>
            <button
              className="logout"
              onClick={() => void auth.signOut()}
              aria-label="Sair da conta"
            >
              <LogOut size={18} aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="page-wrap">
        {feedback && <Feedback {...feedback} />}
        {page === 'catalog' && <CatalogPage />}
        {page === 'shelf' && !staff && <ShelfPage />}
        {page === 'service' && staff && <ServicePage />}
        {page === 'notices' && <NoticesPage />}
        {page === 'people' && model.librarian && <PeoplePage />}
        <footer className="page-footer">
          <span>
            EstanteGil <span className="footer-dot">·</span> ETE Adv. José David Gil Rodrigues
          </span>
          <span>Feito para fazer histórias circularem.</span>
        </footer>
      </main>
      <nav className="mobile-nav" aria-label="Navegação móvel">
        {navItems.map(({ id, text, icon: Icon }) => (
          <button
            key={id}
            aria-current={page === id ? 'page' : undefined}
            className={page === id ? 'selected' : ''}
            onClick={() => navigate(id)}
          >
            <Icon size={22} aria-hidden="true" />
            <span>{text}</span>
          </button>
        ))}
      </nav>

      <LibraryDialogs />
    </LibraryContext.Provider>
  );
}
