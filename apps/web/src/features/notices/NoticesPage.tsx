import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, BookMarked, BookOpen, Megaphone, Send, Trash2 } from 'lucide-react';
import { useLibraryContext } from '../../state/useLibrary';
import { api, ApiError } from '../../lib/api';
import { dateLabel } from '../../lib/format';
import type { Notice, NoticeKind } from '../../domain/types';
import { EmptyState, Feedback, Modal } from '../../components/ui';

const kinds: Record<
  NoticeKind,
  { label: string; eyebrow: string; icon: typeof BookOpen; tone: string }
> = {
  RECOMMENDATION: {
    label: 'Indicação',
    eyebrow: 'INDICAÇÃO DA MONITORIA',
    icon: BookMarked,
    tone: '',
  },
  CARE: {
    label: 'Cuidado com o acervo',
    eyebrow: 'CUIDADO COM O ACERVO',
    icon: BookOpen,
    tone: 'green',
  },
  GENERAL: { label: 'Aviso', eyebrow: 'AVISO DA BIBLIOTECA', icon: Megaphone, tone: 'blue' },
};
const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Algo deu errado. Tente novamente.';

export function NoticesPage() {
  const { headingRef, navigate, staff } = useLibraryContext();
  const [notices, setNotices] = useState<Notice[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [kind, setKind] = useState<NoticeKind>('GENERAL');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState('');
  const [done, setDone] = useState('');
  const [removing, setRemoving] = useState<Notice | null>(null);
  const [removeError, setRemoveError] = useState('');

  const load = useCallback(async () => {
    try {
      setNotices(await api.notices());
      setLoadError('');
    } catch (error) {
      setLoadError(messageOf(error));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function publish(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      await api.publishNotice(kind, title, body);
      setTitle('');
      setBody('');
      setFormError('');
      setDone('Aviso publicado no mural.');
      await load();
    } catch (error) {
      setFormError(messageOf(error));
      setDone('');
    } finally {
      setSending(false);
    }
  }
  async function remove() {
    if (!removing) return;
    try {
      await api.removeNotice(removing.id);
      setRemoving(null);
      setDone('Aviso removido do mural.');
      await load();
    } catch (error) {
      setRemoveError(messageOf(error));
    }
  }

  return (
    <>
      <div className="page-heading">
        <p className="eyebrow">DA BIBLIOTECA PARA VOCÊ</p>
        <h1 ref={headingRef} tabIndex={-1}>
          Nosso mural
        </h1>
        <p>Recados, descobertas e bons motivos para passar por aqui.</p>
      </div>
      {done && <Feedback message={done} />}
      {staff && (
        <form className="notice-composer" onSubmit={publish} aria-labelledby="composer-title">
          <h2 id="composer-title">Publicar no mural</h2>
          <div className="filters" role="group" aria-label="Tipo de aviso">
            {(Object.keys(kinds) as NoticeKind[]).map((item) => (
              <button
                type="button"
                key={item}
                aria-pressed={kind === item}
                className={kind === item ? 'filter selected' : 'filter'}
                onClick={() => setKind(item)}
              >
                {kinds[item].label}
              </button>
            ))}
          </div>
          <div className="auth-field">
            <label htmlFor="notice-title">Título</label>
            <input
              id="notice-title"
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </div>
          <div className="auth-field">
            <label htmlFor="notice-body">Texto</label>
            <textarea
              id="notice-body"
              rows={4}
              maxLength={1000}
              value={body}
              aria-describedby="notice-count"
              onChange={(event) => setBody(event.target.value)}
              required
            />
            <small id="notice-count" className="auth-hint">
              {body.length} de 1000 caracteres
            </small>
          </div>
          {formError && <Feedback message={formError} error />}
          <button className="button primary" type="submit" disabled={sending}>
            <Send size={17} aria-hidden="true" />
            Publicar aviso
          </button>
        </form>
      )}
      {notices === null && !loadError && (
        <p className="catalog-status" role="status">
          Carregando o mural…
        </p>
      )}
      {loadError && (
        <EmptyState title="Não foi possível carregar o mural" description={loadError}>
          <button className="button secondary" onClick={() => void load()}>
            Tentar de novo
          </button>
        </EmptyState>
      )}
      {notices && !notices.length && (
        <EmptyState
          title="O mural está vazio"
          description="Os avisos da monitoria e da biblioteca aparecem aqui."
        />
      )}
      {notices && notices.length > 0 && (
        <div className="notice-list">
          {notices.map((notice) => {
            const { eyebrow, icon: Icon, tone } = kinds[notice.kind];
            return (
              <article className="notice" key={notice.id}>
                <span className={`notice-icon ${tone}`}>
                  <Icon size={25} aria-hidden="true" />
                </span>
                <div>
                  <span className="eyebrow">{eyebrow}</span>
                  <h2>{notice.title}</h2>
                  <p className="notice-body">{notice.body}</p>
                  <small className="notice-meta">
                    {notice.authorName} · {dateLabel(notice.createdAt)}
                  </small>
                  <div className="notice-actions">
                    {notice.kind === 'RECOMMENDATION' && (
                      <button className="text-button" onClick={() => navigate('catalog')}>
                        Ver as escolhas
                        <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    )}
                    {staff && (
                      <button
                        className="text-button danger-text"
                        aria-label={`Remover o aviso ${notice.title}`}
                        onClick={() => {
                          setRemoveError('');
                          setRemoving(notice);
                        }}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        Remover
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {removing && (
        <Modal title="Remover aviso?" onClose={() => setRemoving(null)}>
          <p className="confirmation-copy">
            “{removing.title}” sai do mural para todos. Isso não pode ser desfeito.
          </p>
          {removeError && <Feedback message={removeError} error />}
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setRemoving(null)}>
              Voltar
            </button>
            <button className="button danger" onClick={() => void remove()}>
              Remover aviso
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
