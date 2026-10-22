import type { Book } from '../domain/types';

export function BookCover({ book, className = '' }: { book: Book; className?: string }) {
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
