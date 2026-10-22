import { ArrowRight, Info, ShieldCheck, Users } from 'lucide-react';
import { LibraryContext, useLibrary } from './state/useLibrary';
import { Feedback } from './components/ui';
import { LibraryDialogs } from './components/LibraryDialogs';
import { CatalogPage } from './features/catalog/CatalogPage';
import { ShelfPage } from './features/shelf/ShelfPage';
import { ServicePage } from './features/service/ServicePage';
import { NoticesPage } from './features/notices/NoticesPage';
export default function App() {
  const model = useLibrary();
  const { staff, page, toggleView, navigate, navItems, feedback } = model;
  return (
    <LibraryContext.Provider value={model}>
      <a className="skip-link" href="#main">
        Ir para o conteúdo
      </a>
      <div className="demo-banner">
        <span>
          <Info size={15} aria-hidden="true" />
          <strong>Prévia interativa</strong>
          <span className="demo-explanation"> · Dados fictícios. Reinicia ao recarregar.</span>
        </span>
        <button onClick={toggleView}>
          <Users size={15} aria-hidden="true" />
          {staff ? 'Ver como aluno' : 'Ver como equipe'}
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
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
              <strong>{staff ? 'Equipe da biblioteca' : 'Marina Oliveira'}</strong>
              <small>{staff ? 'Visão de atendimento' : '2º ano · DS'}</small>
            </div>
            <span className={`avatar ${staff ? 'staff-avatar' : ''}`} aria-hidden="true">
              {staff ? <ShieldCheck size={21} /> : 'MO'}
            </span>
          </div>
        </div>
      </header>
      <main id="main" className="page-wrap">
        {feedback && <Feedback {...feedback} />}
        {page === 'catalog' && <CatalogPage />}
        {page === 'shelf' && <ShelfPage />}
        {page === 'service' && <ServicePage />}
        {page === 'notices' && <NoticesPage />}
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
