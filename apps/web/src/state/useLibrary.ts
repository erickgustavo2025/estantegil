import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Bell, BookMarked, BookOpen, ClipboardList, Users } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { Book, Circulation, Person, Policy } from '../domain/types';
import { firstLoan } from '../lib/loans';
import { searchText } from '../lib/format';

type Page = 'catalog' | 'shelf' | 'notices' | 'service' | 'people';
type Dialog =
  | { kind: 'book'; book: Book }
  | { kind: 'receipt'; id: string }
  | { kind: 'cancel' | 'checkout' | 'return'; id: string }
  | { kind: 'scanner' }
  | { kind: 'new-book' }
  | null;

const fallbackPolicy: Policy = { maxActive: 2, loanDays: 7, holdHours: 24 };
const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Algo deu errado. Tente novamente.';

export function useLibrary(user: Person | null) {
  const staff = !!user && user.role !== 'STUDENT';
  const librarian = user?.role === 'LIBRARIAN';
  const [books, setBooks] = useState<Book[]>([]);
  const [policy, setPolicy] = useState<Policy>(fallbackPolicy);
  const [personal, setPersonal] = useState<Circulation[]>([]);
  const [held, setHeld] = useState<Circulation[]>([]);
  const [borrowed, setBorrowed] = useState<Circulation[]>([]);
  const [found, setFound] = useState<Circulation[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState<Page>('catalog');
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

  const [lastRefresh, setLastRefresh] = useState<string>();
  const pending = useRef<Person | null>(null);
  const refresh = useCallback(async () => {
    if (!user || pending.current === user) return;
    pending.current = user;
    setLoading(true);
    try {
      const [nextBooks, nextPolicy] = await Promise.all([api.books(), api.policy()]);
      if (pending.current !== user) return;
      setBooks(nextBooks);
      setPolicy(nextPolicy);
      if (user.role !== 'STUDENT') {
        const [holds, loans] = await Promise.all([api.holds(), api.loans()]);
        if (pending.current !== user) return;
        setHeld(holds.sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt)));
        setLastRefresh(new Date().toISOString());
        setBorrowed(loans);
      } else {
        const records = await api.mine();
        if (pending.current !== user) return;
        setPersonal(records);
      }
      setLoadError('');
    } catch (error) {
      if (pending.current === user) setLoadError(messageOf(error));
    } finally {
      if (pending.current === user) {
        pending.current = null;
        setLoading(false);
      }
    }
  }, [user]);

  useEffect(() => {
    // Carrega do servidor ao entrar; sem usuário, descarta tudo o que era da sessão anterior.
    setLastRefresh(undefined);
    if (user) void refresh();
    else {
      pending.current = null;
      setLoading(false);
      setBooks([]);
      setPersonal([]);
      setHeld([]);
      setBorrowed([]);
      setFound([]);
    }
  }, [user, refresh]);

  useEffect(() => {
    if (!staff || page !== 'service') return;
    const update = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    update();
    const timer = window.setInterval(update, 30000);
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [staff, page, refresh]);

  const currentLoan = firstLoan(personal);
  const loanBook = books.find((b) => b.id === currentLoan?.bookId);
  const filteredBooks = useMemo(
    () =>
      books.filter(
        (book) =>
          (category === 'Todos' || category === book.category) &&
          searchText(`${book.title} ${book.author}`).includes(searchText(query.trim())),
      ),
    [books, category, query],
  );
  const selectedRecord =
    dialog && 'id' in dialog
      ? [...personal, ...held, ...borrowed, ...found].find((r) => r.id === dialog.id)
      : undefined;
  const selectedBook = books.find((b) => b.id === selectedRecord?.bookId);

  function navigate(next: Page) {
    setPage(next);
    setFeedback(null);
    window.scrollTo({ top: 0 });
  }
  function open(next: Dialog) {
    setDialogError('');
    setCodeError('');
    setDamaged(false);
    setDialog(next);
  }
  function close() {
    setDialog(null);
    setDialogError('');
  }
  /** Executa uma ação no servidor, atualiza as listas e informa o resultado no diálogo aberto. */
  async function apply(run: () => Promise<unknown>, message: string) {
    setBusy(true);
    try {
      await run();
      await refresh();
      setFeedback({ message });
      return true;
    } catch (error) {
      setDialogError(messageOf(error));
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function makeReservation(book: Book) {
    setBusy(true);
    try {
      const record = await api.reserve(book.id);
      await refresh();
      setFeedback({ message: 'Reserva criada. Confira seu comprovante.' });
      setPage('shelf');
      open({ kind: 'receipt', id: record.id });
    } catch (error) {
      setDialogError(messageOf(error));
    } finally {
      setBusy(false);
    }
  }
  async function findCode(value = code) {
    const scanning = dialog?.kind === 'scanner';
    setBusy(true);
    try {
      const record = await api.lookup(value);
      setFound((current) => [record, ...current.filter((r) => r.id !== record.id)]);
      setCodeError('');
      open({ kind: record.state === 'RESERVED' ? 'checkout' : 'return', id: record.id });
    } catch (error) {
      setCodeError(messageOf(error));
      if (!scanning) codeRef.current?.focus();
    } finally {
      setBusy(false);
    }
  }
  function notify(message: string) {
    setFeedback({ message });
  }
  function enter(role: Person['role']) {
    setPage(role === 'STUDENT' ? 'catalog' : 'service');
    setFeedback(null);
    setQuery('');
    setCategory('Todos');
    setCode('');
    setCodeError('');
    close();
  }
  const navItems = staff
    ? [
        { id: 'service' as Page, text: 'Atendimento', icon: ClipboardList },
        { id: 'catalog' as Page, text: 'Acervo', icon: BookOpen },
        ...(librarian ? [{ id: 'people' as Page, text: 'Pessoas', icon: Users }] : []),
        { id: 'notices' as Page, text: 'Avisos', icon: Bell },
      ]
    : [
        { id: 'catalog' as Page, text: 'Explorar', icon: BookOpen },
        { id: 'shelf' as Page, text: 'Minha estante', icon: BookMarked },
        { id: 'notices' as Page, text: 'Avisos', icon: Bell },
      ];

  return {
    books,
    policy,
    page,
    staff,
    librarian,
    user,
    query,
    category,
    dialog,
    feedback,
    dialogError,
    code,
    codeError,
    damaged,
    serviceTab,
    loading,
    lastRefresh,
    loadError,
    busy,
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
    refresh,
    makeReservation,
    findCode,
    notify,
    enter,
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
