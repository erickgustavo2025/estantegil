import { LogOut, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { hasToken, wake } from './lib/api';
import { takePasswordLink } from './lib/passwordLink';
import { useAuth } from './state/useAuth';
import { AuthPage } from './features/auth/AuthPage';
import { LibraryContext, useLibrary } from './state/useLibrary';
import { Feedback } from './components/ui';
import { ServerNotice } from './components/ServerNotice';
import { LibraryDialogs } from './components/LibraryDialogs';
import { CatalogPage } from './features/catalog/CatalogPage';
import { ShelfPage } from './features/shelf/ShelfPage';
import { ServicePage } from './features/service/ServicePage';
import { NoticesPage } from './features/notices/NoticesPage';
import { PeoplePage } from './features/people/PeoplePage';
// Fora do componente: o código sai da barra de endereço uma vez só, com ou sem conta aberta.
const openedLink = takePasswordLink();

export default function App() {
  const [link, setLink] = useState(openedLink);
  const auth = useAuth();
  const model = useLibrary(auth.user);
  const { staff, page, navigate, navItems, feedback, enter } = model;
  const { user } = auth;
  useEffect(() => {
    if (!hasToken()) void wake();
  }, []);
  if (auth.restoring)
    return (
      <div className="boot">
        {auth.restoreError ? (
          <>
            <Feedback message={auth.restoreError} error />
            <p>Sua conta continua aberta neste aparelho.</p>
            <div className="boot-actions">
              <button className="button primary" onClick={() => void auth.restore()}>
                Tentar de novo
              </button>
              <button className="button secondary" onClick={auth.forget}>
                Entrar com outra conta
              </button>
            </div>
          </>
        ) : (
          <>
            <p role="status">Carregando…</p>
            <ServerNotice />
          </>
        )}
      </div>
    );
  if (!user || link)
    return (
      <>
        <a className="skip-link" href="#main">
          Ir para o conteúdo
        </a>
        <AuthPage
          auth={auth}
          link={link}
          onLeaveLink={() => setLink(null)}
          onEnter={(person) => enter(person.role)}
        />
      </>
    );
  return (
    <LibraryContext.Provider value={model}>
      <a className="skip-link" href="#main">
        Ir para o conteúdo
      </a>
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
        <ServerNotice />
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
