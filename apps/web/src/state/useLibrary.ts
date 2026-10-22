import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BookMarked, BookOpen, ClipboardList } from 'lucide-react';
import { books } from '../domain/catalog';
import { createDemo, isActive, reserve, student } from '../domain/demo';
import type { Book, Result } from '../domain/types';
import { searchText } from '../lib/format';

type Page = 'catalog' | 'shelf' | 'notices' | 'service';
type Dialog =
  | { kind: 'book'; book: Book }
  | { kind: 'receipt'; id: string }
  | { kind: 'cancel' | 'checkout' | 'return'; id: string }
  | { kind: 'scanner' }
  | null;

export function useLibrary() {
  const [library, setLibrary] = useState(createDemo);
  const [page, setPage] = useState<Page>('catalog');
  const [staff, setStaff] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todos');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean } | null>(null);
  const [dialogError, setDialogError] = useState('');
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [damaged, setDamaged] = useState(false);
  const [serviceTab, setServiceTab] = useState<'holds' | 'loans'>('holds');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [page]);
  const personal = library.circulation.filter((r) => r.studentId === student.id && isActive(r));
  const currentLoan = personal.find((r) => r.state === 'BORROWED');
  const loanBook = books.find((b) => b.id === currentLoan?.bookId);
  const filteredBooks = useMemo(
    () =>
      books.filter(
        (book) =>
          (category === 'Todos' || category === book.category) &&
          searchText(`${book.title} ${book.author}`).includes(searchText(query.trim())),
      ),
    [category, query],
  );
  const held = library.circulation.filter((r) => r.state === 'RESERVED' && isActive(r));
  const borrowed = library.circulation.filter((r) => r.state === 'BORROWED');
  const selectedRecord =
    dialog && 'id' in dialog ? library.circulation.find((r) => r.id === dialog.id) : undefined;
  const selectedBook = books.find((b) => b.id === selectedRecord?.bookId);

  function navigate(next: Page) {
    setPage(next);
    setFeedback(null);
    window.scrollTo({ top: 0 });
  }
  function open(next: Dialog) {
    setDialogError('');
    setDamaged(false);
    setDialog(next);
  }
  function close() {
    setDialog(null);
    setDialogError('');
  }
  function apply(result: Result, message: string) {
    if (!result.ok) {
      setDialogError(result.error);
      return false;
    }
    setLibrary(result.state);
    setFeedback({ message });
    return true;
  }
  function makeReservation(book: Book) {
    const result = reserve(library, book.id);
    if (apply(result, 'Reserva criada nesta demonstração. Confira seu comprovante.')) {
      setPage('shelf');
      if (result.ok && result.record) open({ kind: 'receipt', id: result.record.id });
    }
  }
  function toggleView() {
    setStaff(!staff);
    navigate(staff ? 'catalog' : 'service');
    close();
  }
  const navItems = staff
    ? [
        { id: 'service' as Page, text: 'Atendimento', icon: ClipboardList },
        { id: 'catalog' as Page, text: 'Acervo', icon: BookOpen },
        { id: 'notices' as Page, text: 'Avisos', icon: Bell },
      ]
    : [
        { id: 'catalog' as Page, text: 'Explorar', icon: BookOpen },
        { id: 'shelf' as Page, text: 'Minha estante', icon: BookMarked },
        { id: 'notices' as Page, text: 'Avisos', icon: Bell },
      ];

  return {
    library,
    page,
    staff,
    query,
    category,
    dialog,
    feedback,
    dialogError,
    code,
    codeError,
    damaged,
    serviceTab,
    headingRef,
    searchRef,
    codeRef,
    personal,
    currentLoan,
    loanBook,
    filteredBooks,
    held,
    borrowed,
    selectedRecord,
    selectedBook,
    navigate,
    open,
    close,
    apply,
    makeReservation,
    toggleView,
    navItems,
    setQuery,
    setCategory,
    setCode,
    setCodeError,
    setServiceTab,
    setDamaged,
  };
}

export const LibraryContext = createContext<ReturnType<typeof useLibrary> | null>(null);
export function useLibraryContext() {
  const model = useContext(LibraryContext);
  if (!model) throw new Error('LibraryContext ausente');
  return model;
}
