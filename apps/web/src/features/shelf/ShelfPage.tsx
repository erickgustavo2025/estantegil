import { BookMarked, QrCode, CalendarDays, ArrowRight, Info } from 'lucide-react';
import { useLibraryContext } from '../../state/useLibrary';
import { dueLabel } from '../../lib/loans';
import { dateLabel, timeLabel } from '../../lib/format';
import { BookCover } from '../../components/BookCover';
import { EmptyState, Status } from '../../components/ui';
export function ShelfPage() {
  const { headingRef, personal, books, policy, open, navigate } = useLibraryContext();
  const loans = personal.filter((r) => r.state === 'BORROWED').length;
  const reservations = personal.filter((r) => r.state === 'RESERVED').length;
  return (
    <>
      <div className="page-heading">
        <p className="eyebrow">SEU ENCONTRO COM OS LIVROS</p>
        <h1 ref={headingRef} tabIndex={-1}>
          Minha estante
        </h1>
        <p>O que está com você e o que vem na próxima leitura.</p>
      </div>
      <div className="shelf-summary">
        <span>
          <BookMarked size={19} aria-hidden="true" />
          {loans} {loans === 1 ? 'emprestado' : 'emprestados'}
        </span>
        <span>
          <QrCode size={19} aria-hidden="true" />
          {reservations} {reservations === 1 ? 'reservado' : 'reservados'}
        </span>
        <small>Até {policy.maxActive} livros por vez</small>
      </div>
      <div className="shelf-list">
        {personal.length ? (
          personal.map((record) => {
            const book = books.find((b) => b.id === record.bookId);
            if (!book) return null;
            return (
              <article className="shelf-item" key={record.id}>
                <BookCover book={book} />
                <div className="shelf-item-info">
                  <Status tone={record.state === 'RESERVED' ? 'info' : 'success'}>
                    {record.state === 'RESERVED' ? 'Aguardando retirada' : 'Com você'}
                  </Status>
                  <h2>{book.title}</h2>
                  <p>{book.author}</p>
                  <div className="record-date">
                    <CalendarDays size={17} aria-hidden="true" />
                    {record.state === 'RESERVED'
                      ? `Retire até ${dateLabel(record.expiresAt)}, ${timeLabel(record.expiresAt)}`
                      : dueLabel(record.dueAt!)}
                  </div>
                  {record.state === 'RESERVED' ? (
                    <button
                      className="button primary"
                      onClick={() => open({ kind: 'receipt', id: record.id })}
                    >
                      <QrCode size={18} aria-hidden="true" />
                      Ver comprovante
                    </button>
                  ) : (
                    <p className="subtle-note">
                      Entregue o exemplar à equipe para registrar a devolução.
                    </p>
                  )}
                </div>
              </article>
            );
          })
        ) : (
          <EmptyState
            title="Tem espaço para uma nova história"
            description="Explore o acervo e reserve sua próxima leitura."
          >
            <button className="button primary" onClick={() => navigate('catalog')}>
              Explorar livros
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </EmptyState>
        )}
      </div>
      <div className="info-strip">
        <Info size={20} aria-hidden="true" />
        <p>
          Renovação e fila de espera chegarão em uma próxima versão. Para combinar outro prazo,
          converse com a biblioteca.
        </p>
      </div>
    </>
  );
}
