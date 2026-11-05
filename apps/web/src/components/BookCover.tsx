import type { Book } from '../domain/types';

export function BookCover({ book, className = '' }: { book: Book; className?: string }) {
  if (!book.cover)
    return (
      // Livros cadastrados sem capa ganham uma capa desenhada com o título.
      <div
        className={`book-cover generated-cover ${className}`}
        role="img"
        aria-label={`Capa de ${book.title}`}
      >
        <span>{book.title}</span>
        <small>{book.author}</small>
      </div>
    );
  return (
    <div className={`book-cover ${className}`}>
      <img
        src={book.cover}
        alt={`Capa ilustrativa de ${book.title}`}
        width="240"
        height="336"
        loading="lazy"
      />
    </div>
  );
}
