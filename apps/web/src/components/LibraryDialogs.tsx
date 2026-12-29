import { ArrowRight, BookMarked, CalendarDays, Check, CheckCircle2, MapPin } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useLibraryContext } from '../state/useLibrary';
import { api } from '../lib/api';
import { dateLabel, timeLabel } from '../lib/format';
import { BookCover } from './BookCover';
import { Feedback, Modal, Status } from './ui';
import { QrScanner } from './QrScanner';
import { CopiesPanel } from '../features/catalog/CopiesPanel';
import { NewBookDialog } from '../features/catalog/NewBookDialog';
export function LibraryDialogs() {
  const {
    dialog,
    close,
    open,
    policy,
    staff,
    librarian,
    refresh,
    busy,
    dialogError,
    makeReservation,
    selectedRecord,
    selectedBook,
    damaged,
    setDamaged,
    apply,
    codeRef,
    setCode,
    findCode,
    codeError,
    setCodeError,
  } = useLibraryContext();
  return (
    <>
      {dialog?.kind === 'book' && (
        <Modal title="Uma nova leitura" onClose={close} className="book-modal">
          <div className="book-detail">
            <div className={`detail-cover cover-stage-${dialog.book.id}`}>
              <BookCover book={dialog.book} />
            </div>
            <div>
              <span className="eyebrow">{dialog.book.category}</span>
              <h3>{dialog.book.title}</h3>
              <p className="detail-author">{dialog.book.author}</p>
              <Status tone={dialog.book.available ? 'success' : 'muted'}>
                {dialog.book.available ? 'Disponível para reservar' : 'Indisponível no momento'}
              </Status>
              <p className="book-description">{dialog.book.description}</p>
              <div className="book-facts">
                <span>
                  <strong>{dialog.book.year}</strong>Publicação original
                </span>
                <span>
                  <strong>{dialog.book.pages}</strong>Páginas
                </span>
              </div>
            </div>
          </div>
          {dialog.book.recommendation && (
            <div className="recommendation">
              <BookMarked size={21} aria-hidden="true" />
              <p>
                <strong>A monitoria indica</strong>
                {dialog.book.recommendation}
              </p>
            </div>
          )}
          {librarian && <CopiesPanel bookId={dialog.book.id} onChange={() => void refresh()} />}
          {dialog.book.cover && <p className="subtle-note">Capa ilustrativa.</p>}
          {dialogError && <Feedback message={dialogError} error />}
          <div className="modal-actions">
            <button className="button secondary" onClick={close}>
              Voltar ao acervo
            </button>
            {!staff && (
              <button
                className="button primary"
                disabled={!dialog.book.available || busy}
                onClick={() => void makeReservation(dialog.book)}
              >
                {dialog.book.available ? 'Reservar livro' : 'Indisponível'}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        </Modal>
      )}

      {dialog?.kind === 'receipt' && selectedRecord && selectedBook && (
        <Modal title="Seu próximo encontro" onClose={close} className="receipt-modal">
          <div className="receipt-success">
            <span>
              <Check size={25} aria-hidden="true" />
            </span>
            <h3>Reserva feita!</h3>
            <p>Agora é só passar na biblioteca.</p>
          </div>
          <div className="ticket">
            <div className="ticket-book">
              <BookCover book={selectedBook} />
              <div>
                <strong>{selectedBook.title}</strong>
                <p>{selectedBook.author}</p>
                <Status tone="info">Aguardando retirada</Status>
              </div>
            </div>
            <div className="ticket-perforation">
              <span />
            </div>
            <div className="qr-area">
              <QRCodeSVG
                value={selectedRecord.code}
                size={174}
                level="M"
                title="QR code da reserva"
              />
              <p>Mostre este código à equipe</p>
              <strong className="reservation-code">{selectedRecord.code}</strong>
            </div>
            <div className="ticket-details">
              <span>
                <CalendarDays size={18} aria-hidden="true" />
                <span>
                  Retire até
                  <strong>
                    {dateLabel(selectedRecord.expiresAt)}, {timeLabel(selectedRecord.expiresAt)}
                  </strong>
                </span>
              </span>
              <span>
                <MapPin size={18} aria-hidden="true" />
                <span>
                  Onde encontrar<strong>Biblioteca da escola</strong>
                </span>
              </span>
            </div>
          </div>
          <p className="receipt-help">
            Sem câmera? A equipe também pode digitar o código ou localizar sua reserva pelo nome.
          </p>
          <button className="button primary wide" onClick={close}>
            Entendi, até a biblioteca
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          <button
            className="text-button cancel-link"
            onClick={() => open({ kind: 'cancel', id: selectedRecord.id })}
          >
            Cancelar esta reserva
          </button>
        </Modal>
      )}

      {dialog &&
        ['checkout', 'return', 'cancel'].includes(dialog.kind) &&
        selectedRecord &&
        selectedBook && (
          <Modal
            title={
              dialog.kind === 'checkout'
                ? 'Conferir retirada'
                : dialog.kind === 'return'
                  ? 'Conferir devolução'
                  : 'Cancelar reserva?'
            }
            onClose={close}
          >
            <div className="confirmation-book">
              <BookCover book={selectedBook} />
              <div>
                <h3>{selectedBook.title}</h3>
                <p>{selectedRecord.studentName ?? ''}</p>
                <p>
                  {selectedRecord.studentDetail} · {selectedRecord.studentRegistration}
                </p>
                <code>{selectedRecord.code}</code>
              </div>
            </div>
            {dialog.kind === 'checkout' && (
              <>
                <div className="confirmation-details">
                  <span>
                    Exemplar<strong>{selectedRecord.copyId}</strong>
                  </span>
                  <span>
                    Prazo de empréstimo<strong>{policy.loanDays} dias após a retirada</strong>
                  </span>
                </div>
                <p className="confirmation-copy">
                  Confira o aluno e o exemplar. Confirme somente ao entregar o livro.
                </p>
              </>
            )}
            {dialog.kind === 'return' && (
              <>
                <p className="confirmation-copy">
                  Receba e confira o exemplar antes de concluir a devolução.
                </p>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={damaged}
                    onChange={(event) => setDamaged(event.target.checked)}
                  />
                  Exemplar danificado: retirar da disponibilidade.
                </label>
              </>
            )}
            {dialog.kind === 'cancel' && (
              <p className="confirmation-copy">
                O exemplar será liberado para outra pessoa. Você poderá fazer uma nova reserva se
                houver disponibilidade.
              </p>
            )}
            {dialogError && <Feedback message={dialogError} error />}
            <div className="modal-actions">
              <button className="button secondary" onClick={close}>
                Voltar
              </button>
              <button
                className={`button ${dialog.kind === 'cancel' ? 'danger' : 'primary'}`}
                disabled={busy}
                onClick={async () => {
                  const run =
                    dialog.kind === 'checkout'
                      ? () => api.checkout(selectedRecord.id)
                      : dialog.kind === 'return'
                        ? () => api.returnBook(selectedRecord.id, damaged)
                        : () => api.cancel(selectedRecord.id);
                  const message =
                    dialog.kind === 'checkout'
                      ? 'Retirada registrada. O prazo já aparece na estante do aluno.'
                      : dialog.kind === 'return'
                        ? damaged
                          ? 'Devolução registrada. O exemplar danificado ficou indisponível.'
                          : 'Devolução registrada. O exemplar está disponível novamente.'
                        : 'Reserva cancelada. O exemplar voltou ao acervo disponível.';
                  if (await apply(run, message)) close();
                }}
              >
                {dialog.kind === 'checkout'
                  ? 'Confirmar retirada'
                  : dialog.kind === 'return'
                    ? 'Registrar devolução'
                    : 'Cancelar reserva'}
                {dialog.kind !== 'cancel' && <CheckCircle2 size={18} aria-hidden="true" />}
              </button>
            </div>
          </Modal>
        )}

      {dialog?.kind === 'new-book' && <NewBookDialog />}

      {dialog?.kind === 'scanner' && (
        <Modal title="Leitura de QR code" onClose={close} className="scanner-modal">
          {busy ? (
            <p role="status">Buscando…</p>
          ) : codeError ? (
            <>
              <p role="alert">{codeError}</p>
              <button className="button primary" onClick={() => setCodeError('')}>
                Ler outro código
              </button>
            </>
          ) : (
            <QrScanner
              onCode={(value) => {
                setCode(value);
                void findCode(value);
              }}
              onManual={() => {
                close();
                setTimeout(() => codeRef.current?.focus(), 0);
              }}
            />
          )}
        </Modal>
      )}
    </>
  );
}
