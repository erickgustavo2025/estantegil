import { ShieldCheck, ScanLine, Keyboard, ArrowRight, ChevronRight, Info } from 'lucide-react';
import { useLibraryContext } from '../../state/useLibrary';
import { dueLabel, dueStatus } from '../../lib/loans';
import { dateLabel, timeLabel } from '../../lib/format';
import { BookCover } from '../../components/BookCover';
import { EmptyState } from '../../components/ui';
export function ServicePage() {
  const {
    headingRef,
    open,
    books,
    busy,
    findCode,
    code,
    codeRef,
    setCode,
    codeError,
    setCodeError,
    held,
    borrowed,
    refresh,
    loading,
    lastRefresh,
    serviceTab,
    setServiceTab,
  } = useLibraryContext();
  const overdue = borrowed.filter((r) => r.dueAt && dueStatus(r.dueAt) === 'Atrasado').length;
  return (
    <>
      <div className="page-heading service-heading">
        <div>
          <p className="eyebrow">CUIDAR DOS LIVROS. APROXIMAR PESSOAS.</p>
          <h1 ref={headingRef} tabIndex={-1}>
            Vamos atender?
          </h1>
          <p>Confira a reserva, entregue o exemplar e registre a retirada.</p>
        </div>
        <span className="role-label">
          <ShieldCheck size={17} aria-hidden="true" />
          Equipe da biblioteca
        </span>
      </div>
      <div className="service-workspace">
        <section className="checkin-panel" aria-labelledby="checkin-title">
          <span className="scan-illustration">
            <ScanLine size={44} strokeWidth={1.4} aria-hidden="true" />
          </span>
          <h2 id="checkin-title">Um livro. Um novo encontro.</h2>
          <p>
            Localize a reserva pelo QR code
            <br />
            ou pelo código do comprovante.
          </p>
          <button className="button primary wide" onClick={() => open({ kind: 'scanner' })}>
            <ScanLine size={19} aria-hidden="true" />
            Escanear QR code
          </button>
          <div className="or-divider">
            <span />
            ou digite o código
            <span />
          </div>
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void findCode();
            }}
          >
            <label className="field-label" htmlFor="reservation-code">
              Código da reserva ou empréstimo
            </label>
            <div className="code-input">
              <Keyboard size={19} aria-hidden="true" />
              <input
                id="reservation-code"
                ref={codeRef}
                placeholder="EG-XXXXXXXX"
                autoComplete="off"
                spellCheck={false}
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setCodeError('');
                }}
                aria-invalid={!!codeError}
                aria-describedby={codeError ? 'code-error' : undefined}
              />
              <button
                className="icon-button"
                type="submit"
                aria-label="Buscar código"
                disabled={busy}
              >
                <ArrowRight size={20} />
              </button>
            </div>
            {codeError && (
              <p className="field-error" id="code-error" role="alert">
                {codeError}
              </p>
            )}
          </form>
          <p className="staff-hint">
            <ShieldCheck size={16} aria-hidden="true" />
            Confira o aluno antes de entregar o livro.
          </p>
        </section>
        <section className="service-queue" aria-labelledby="queue-title">
          <div className="section-heading">
            <div>
              <h2 id="queue-title">A biblioteca em movimento</h2>
              <p>
                {overdue} {overdue === 1 ? 'empréstimo atrasado' : 'empréstimos atrasados'}
              </p>
              {lastRefresh && <p>Última atualização às {timeLabel(lastRefresh)}</p>}
              <button className="button" disabled={loading} onClick={refresh}>
                Atualizar fila
              </button>
            </div>
          </div>
          <div className="queue-tabs" aria-label="Tipo de atendimento">
            <button
              aria-pressed={serviceTab === 'holds'}
              className={serviceTab === 'holds' ? 'selected' : ''}
              onClick={() => setServiceTab('holds')}
            >
              Retiradas<span>{held.length}</span>
            </button>
            <button
              aria-pressed={serviceTab === 'loans'}
              className={serviceTab === 'loans' ? 'selected' : ''}
              onClick={() => setServiceTab('loans')}
            >
              Devoluções<span>{borrowed.length}</span>
            </button>
          </div>
          {(serviceTab === 'holds' ? held : borrowed).length ? (
            <div className="queue-list">
              {(serviceTab === 'holds' ? held : borrowed).map((record) => {
                const book = books.find((b) => b.id === record.bookId);
                if (!book) return null;
                return (
                  <button
                    className="queue-item"
                    key={record.id}
                    onClick={() =>
                      open({
                        kind: record.state === 'RESERVED' ? 'checkout' : 'return',
                        id: record.id,
                      })
                    }
                  >
                    <BookCover book={book} />
                    <span className="queue-copy">
                      <strong>{record.studentName}</strong>
                      <small>
                        {record.studentDetail} · {record.studentRegistration}
                      </small>
                      <span>{book.title}</span>
                      <small>
                        {record.state === 'RESERVED'
                          ? `Até ${dateLabel(record.expiresAt)}, ${timeLabel(record.expiresAt)}`
                          : dueLabel(record.dueAt!)}
                      </small>
                    </span>
                    <ChevronRight size={20} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="Tudo em dia por aqui"
              description={
                serviceTab === 'holds'
                  ? 'Novas reservas aparecerão nesta lista.'
                  : 'Os empréstimos ativos aparecerão aqui.'
              }
            />
          )}
          <div className="info-strip">
            <Info size={19} aria-hidden="true" />
            <p>A confirmação registra a entrega. Apenas ler o QR code não inicia o empréstimo.</p>
          </div>
        </section>
      </div>
    </>
  );
}
