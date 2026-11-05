import { useState, type FormEvent } from 'react';
import { BookPlus } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import type { Category } from '../../domain/types';
import { Feedback, Modal } from '../../components/ui';
import { useLibraryContext } from '../../state/useLibrary';

export const bookCategories: Category[] = [
  'Literatura brasileira',
  'Ficção',
  'Poesia',
  'Tecnologia',
];

export function NewBookDialog() {
  const { close, refresh, notify } = useLibraryContext();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState<Category>('Literatura brasileira');
  const [description, setDescription] = useState('');
  const [year, setYear] = useState('');
  const [pages, setPages] = useState('');
  const [copies, setCopies] = useState('1');
  const [recommendation, setRecommendation] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      await api.createBook({
        title,
        author,
        category,
        description,
        year: Number(year),
        pages: Number(pages),
        copies: Number(copies),
        recommendation: recommendation || undefined,
      });
      await refresh();
      notify(`“${title.trim()}” entrou no acervo.`);
      close();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Algo deu errado. Tente novamente.');
    } finally {
      setSending(false);
    }
  }

  const field = (id: string, label: string, input: React.ReactNode) => (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      {input}
    </div>
  );
  return (
    <Modal title="Cadastrar livro" onClose={close} className="new-book-modal">
      <form className="new-book-form" onSubmit={submit}>
        {field(
          'book-title',
          'Título',
          <input
            id="book-title"
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />,
        )}
        {field(
          'book-author',
          'Autoria',
          <input
            id="book-author"
            maxLength={120}
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            required
          />,
        )}
        <div className="auth-field">
          <span className="field-label-text" id="book-category">
            Categoria
          </span>
          <div className="filters" role="group" aria-labelledby="book-category">
            {bookCategories.map((item) => (
              <button
                type="button"
                key={item}
                aria-pressed={category === item}
                className={category === item ? 'filter selected' : 'filter'}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        {field(
          'book-description',
          'Descrição',
          <textarea
            id="book-description"
            rows={3}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />,
        )}
        <div className="new-book-numbers">
          {field(
            'book-year',
            'Ano',
            <input
              id="book-year"
              type="number"
              inputMode="numeric"
              min={0}
              value={year}
              onChange={(e) => setYear(e.target.value)}
              required
            />,
          )}
          {field(
            'book-pages',
            'Páginas',
            <input
              id="book-pages"
              type="number"
              inputMode="numeric"
              min={1}
              value={pages}
              onChange={(e) => setPages(e.target.value)}
              required
            />,
          )}
          {field(
            'book-copies',
            'Exemplares',
            <input
              id="book-copies"
              type="number"
              inputMode="numeric"
              min={1}
              max={20}
              value={copies}
              onChange={(e) => setCopies(e.target.value)}
              required
            />,
          )}
        </div>
        {field(
          'book-recommendation',
          'Indicação da monitoria (opcional)',
          <textarea
            id="book-recommendation"
            rows={2}
            maxLength={300}
            value={recommendation}
            onChange={(e) => setRecommendation(e.target.value)}
          />,
        )}
        {error && <Feedback message={error} error />}
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={close}>
            Voltar
          </button>
          <button className="button primary" type="submit" disabled={sending}>
            <BookPlus size={18} aria-hidden="true" />
            Cadastrar livro
          </button>
        </div>
      </form>
    </Modal>
  );
}
