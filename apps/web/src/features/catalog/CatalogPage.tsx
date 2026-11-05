import { ArrowRight, BookOpen, BookMarked, BookPlus, Clock3, Search, X } from 'lucide-react';
import { useLibraryContext } from '../../state/useLibrary';
import { dateLabel } from '../../lib/format';
import { BookCover } from '../../components/BookCover';
import { EmptyState, Status } from '../../components/ui';
const categories = ['Todos', 'Literatura brasileira', 'Ficção', 'Poesia', 'Tecnologia'];
export function CatalogPage() {
  const {
    books,
    loading,
    loadError,
    refresh,
    staff,
    librarian,
    currentLoan,
    loanBook,
    headingRef,
    navigate,
    searchRef,
    query,
    setQuery,
    category,
    setCategory,
    filteredBooks,
    open,
  } = useLibraryContext();
  const featured = books.find((book) => book.recommendation);
  const fanBooks = featured
    ? [...books.filter((book) => book.id !== featured.id).slice(0, 2), featured]
    : [];
  return (
    <>
      <section className="welcome">
        <div>
          <p className="eyebrow">SUA BIBLIOTECA, MAIS PERTO</p>
          <h1 ref={headingRef} tabIndex={-1}>
            {staff ? (
              'Histórias que circulam.'
            ) : (
              <>
                Sua próxima história <br className="mobile-break" />
                começa aqui.
              </>
            )}
          </h1>
          <p className="intro">
            Explore o acervo, encontre uma boa leitura e reserve para buscar na escola.
          </p>
        </div>
        <div className="welcome-aside">
          <span className="edition-stamp">
            <BookOpen size={25} aria-hidden="true" />
            <span>
              Uma escola.
              <br />
              <strong>Muitas histórias.</strong>
            </span>
          </span>
          <p>
            ETE Adv. José David
            <br />
            Gil Rodrigues
          </p>
        </div>
      </section>
      {!staff && currentLoan && loanBook && (
        <button className="due-banner" onClick={() => navigate('shelf')}>
          <span className="due-icon">
            <Clock3 size={22} aria-hidden="true" />
          </span>
          <span>
            <strong>Uma história está com você</strong>
            <span>
              {loanBook.title} <span className="due-separator">·</span> Devolver até{' '}
              {dateLabel(currentLoan.dueAt!)}
            </span>
          </span>
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      )}
      {featured && (
        <section className="featured" aria-labelledby="featured-title">
          <div className="featured-copy">
            <span className="featured-tag">
              <BookMarked size={14} aria-hidden="true" />
              Escolha da monitoria
            </span>
            <h2 id="featured-title">{featured.title}</h2>
            <p className="featured-author">{featured.author}</p>
            <p className="featured-quote">{featured.recommendation}</p>
            <button
              className="button featured-action"
              onClick={() => open({ kind: 'book', book: featured })}
            >
              Conhecer {featured.title}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="featured-stack" aria-hidden="true">
            {fanBooks.map((book, index) => (
              <BookCover key={book.id} book={book} className={`fan fan-${index}`} />
            ))}
          </div>
        </section>
      )}
      <section aria-label="Pesquisar no acervo" className="catalog-search">
        <label className="search-box" htmlFor="catalog-search">
          <Search size={21} aria-hidden="true" />
          <input
            ref={searchRef}
            id="catalog-search"
            type="search"
            placeholder="Qual vai ser sua próxima leitura?"
            aria-label="Buscar por título ou autor"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              className="icon-button"
              aria-label="Limpar busca"
              onClick={(event) => {
                event.preventDefault();
                setQuery('');
                searchRef.current?.focus();
              }}
            >
              <X size={19} />
            </button>
          )}
          <span className="search-hint">Título ou autor</span>
        </label>
        <div className="filters" aria-label="Categorias">
          {categories.map((item) => (
            <button
              key={item}
              aria-pressed={category === item}
              className={category === item ? 'filter selected' : 'filter'}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </section>
      <section className="catalog-section" aria-labelledby="catalog-title">
        <div className="section-heading">
          <div>
            <h2 id="catalog-title">
              {query
                ? 'Resultado da busca'
                : category === 'Todos'
                  ? 'Encontre na nossa estante'
                  : category}
            </h2>
            <p aria-live="polite">
              {filteredBooks.length}{' '}
              {filteredBooks.length === 1 ? 'livro para descobrir' : 'livros para descobrir'}
            </p>
          </div>
          {librarian ? (
            <button className="button secondary" onClick={() => open({ kind: 'new-book' })}>
              <BookPlus size={18} aria-hidden="true" />
              Cadastrar livro
            </button>
          ) : (
            <span className="collection-label">
              <span />
              Acervo da escola
            </span>
          )}
        </div>
        {loading && !books.length ? (
          <p className="catalog-status" role="status">
            Carregando o acervo…
          </p>
        ) : loadError && !books.length ? (
          <EmptyState title="Não foi possível carregar o acervo" description={loadError}>
            <button className="button secondary" onClick={() => void refresh()}>
              Tentar de novo
            </button>
          </EmptyState>
        ) : filteredBooks.length ? (
          <div className="book-grid">
            {filteredBooks.map((book) => {
              const available = book.available;
              return (
                <button
                  className="book-item"
                  key={book.id}
                  onClick={() => open({ kind: 'book', book })}
                  aria-label={`Ver ${book.title}`}
                >
                  <div className={`cover-stage cover-stage-${book.id}`}>
                    {book.recommendation && (
                      <span className="curator-tag">
                        <BookMarked size={12} aria-hidden="true" />
                        Escolha da monitoria
                      </span>
                    )}
                    <BookCover book={book} />
                    <span className="book-open-indicator">
                      <ArrowRight size={18} aria-hidden="true" />
                    </span>
                  </div>
                  <div className="book-info">
                    <span className="book-category">{book.category}</span>
                    <h3>{book.title}</h3>
                    <p>{book.author}</p>
                    <Status tone={available ? 'success' : 'muted'}>
                      {available ? 'Disponível' : 'Indisponível no momento'}
                    </Status>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="Essa leitura ainda não apareceu"
            description="Tente outro título, procure pelo autor ou explore todas as categorias."
          >
            <button
              className="button secondary"
              onClick={() => {
                setQuery('');
                setCategory('Todos');
                searchRef.current?.focus();
              }}
            >
              Limpar filtros
            </button>
          </EmptyState>
        )}
      </section>
      <aside className="reading-note">
        <BookMarked size={26} aria-hidden="true" />
        <div>
          <h3>Uma indicação pode abrir um mundo.</h3>
          <p>As escolhas da monitoria têm um marcador amarelo. Procure por ele na estante.</p>
        </div>
      </aside>
    </>
  );
}
