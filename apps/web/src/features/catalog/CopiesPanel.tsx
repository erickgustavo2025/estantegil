import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import type { Copy, CopyStatus } from '../../domain/types';
import { Feedback, Status } from '../../components/ui';

const labels: Record<CopyStatus, { text: string; tone: 'success' | 'info' | 'warning' | 'muted' }> =
  {
    AVAILABLE: { text: 'Disponível', tone: 'success' },
    RESERVED: { text: 'Reservado', tone: 'info' },
    BORROWED: { text: 'Emprestado', tone: 'warning' },
    DAMAGED: { text: 'Danificado', tone: 'muted' },
  };
const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Algo deu errado. Tente novamente.';

/** Exemplares de uma obra, para a bibliotecária. O aluno nunca vê esta lista. */
export function CopiesPanel({ bookId, onChange }: { bookId: string; onChange: () => void }) {
  const [copies, setCopies] = useState<Copy[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState('');
  const [done, setDone] = useState('');

  const load = useCallback(async () => {
    try {
      setCopies(await api.copies(bookId));
      setError('');
    } catch (err) {
      setError(messageOf(err));
    }
  }, [bookId]);
  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setConfirming('');
    setDone('');
    try {
      await action();
      await load();
      onChange();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  const setCondition = (copy: Copy) =>
    run(async () => {
      const next = copy.condition === 'GOOD' ? 'DAMAGED' : 'GOOD';
      const { reservation } = await api.setCondition(copy.id, next);
      if (reservation === 'MOVED') setDone('A reserva passou para outro exemplar.');
      if (reservation === 'CANCELED')
        setDone('A reserva foi cancelada. O aluno verá o aviso em Minha estante.');
    });

  return (
    <section className="copies-panel" aria-labelledby="copies-title">
      <div className="copies-heading">
        <h3 id="copies-title">Exemplares</h3>
        <button
          className="text-button"
          disabled={busy}
          onClick={() => void run(() => api.addCopy(bookId))}
        >
          <Plus size={16} aria-hidden="true" />
          Adicionar exemplar
        </button>
      </div>
      {error && <Feedback message={error} error />}
      {done && <Feedback message={done} />}
      {copies === null && !error && <p className="subtle-note">Carregando exemplares…</p>}
      {copies && (
        <ul className="copies-list">
          {copies.map((copy) => (
            <li key={copy.id}>
              <code>{copy.id}</code>
              <Status tone={labels[copy.status].tone}>{labels[copy.status].text}</Status>
              <button
                className="text-button"
                disabled={busy}
                aria-expanded={copy.status === 'RESERVED' ? confirming === copy.id : undefined}
                onClick={() =>
                  copy.status === 'RESERVED' ? setConfirming(copy.id) : void setCondition(copy)
                }
              >
                {copy.condition === 'GOOD' ? 'Marcar como danificado' : 'Voltar a circular'}
              </button>
              {confirming === copy.id && (
                <div
                  className="copy-confirm"
                  role="alert"
                  ref={(box) => box?.scrollIntoView({ block: 'center' })}
                >
                  <p>
                    Este exemplar está reservado. A reserva passa para outro exemplar livre; se não
                    houver, ela é cancelada e o aluno é avisado.
                  </p>
                  <button
                    className="button primary"
                    disabled={busy}
                    onClick={() => void setCondition(copy)}
                  >
                    Marcar mesmo assim
                  </button>
                  <button className="text-button" onClick={() => setConfirming('')}>
                    Desistir
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
