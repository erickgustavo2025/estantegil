import { books } from './catalog';
import type { Circulation, LibraryState, Result } from './types';

export const student = {
  id: 'student-demo',
  name: 'Marina',
  fullName: 'Marina Oliveira',
  classroom: '2º ano · Desenvolvimento de Sistemas',
};
export const policy = { maxActive: 2, loanDays: 7, holdHours: 24 };
const hoursFrom = (now: Date, hours: number) =>
  new Date(now.getTime() + hours * 3_600_000).toISOString();

export function createDemo(now = new Date()): LibraryState {
  return {
    copies: books.flatMap((book) => [
      { id: `${book.id}-01`, bookId: book.id, condition: 'GOOD' as const },
      {
        id: `${book.id}-02`,
        bookId: book.id,
        condition: book.id === 'mensagem' ? ('DAMAGED' as const) : ('GOOD' as const),
      },
    ]),
    circulation: [
      {
        id: 'hold-luiza',
        code: 'EG-LUIZA1',
        studentId: 'other-student',
        studentName: 'Luiza Santos',
        copyId: 'mensagem-01',
        bookId: 'mensagem',
        state: 'RESERVED',
        createdAt: now.toISOString(),
        expiresAt: hoursFrom(now, 24),
      },
      {
        id: 'loan-marina',
        code: 'EG-MARINA',
        studentId: student.id,
        studentName: student.fullName,
        copyId: 'pequeno-principe-01',
        bookId: 'pequeno-principe',
        state: 'BORROWED',
        createdAt: hoursFrom(now, -48),
        expiresAt: hoursFrom(now, -24),
        dueAt: hoursFrom(now, 120),
      },
    ],
  };
}

export function isActive(record: Circulation, now = new Date()) {
  return (
    record.state === 'BORROWED' || (record.state === 'RESERVED' && new Date(record.expiresAt) > now)
  );
}

export function availableCopies(state: LibraryState, bookId: string, now = new Date()) {
  return state.copies.filter(
    (copy) =>
      copy.bookId === bookId &&
      copy.condition === 'GOOD' &&
      !state.circulation.some((r) => r.copyId === copy.id && isActive(r, now)),
  );
}

export function reserve(state: LibraryState, bookId: string, now = new Date()): Result {
  const active = state.circulation.filter((r) => r.studentId === student.id && isActive(r, now));
  if (active.some((r) => r.bookId === bookId))
    return {
      ok: false,
      error: 'Você já tem uma reserva ou empréstimo deste livro. Veja em Minha estante.',
    };
  if (active.length >= policy.maxActive)
    return {
      ok: false,
      error:
        'Você já tem dois livros entre reservas e empréstimos. Cancele uma reserva ou devolva um exemplar para continuar.',
    };
  const copy = availableCopies(state, bookId, now)[0];
  if (!copy)
    return {
      ok: false,
      error: 'Este livro ficou indisponível. Escolha outra leitura ou consulte a biblioteca.',
    };
  const id = crypto.randomUUID();
  const record: Circulation = {
    id,
    code: `EG-${id.replaceAll('-', '').slice(0, 8).toUpperCase()}`,
    studentId: student.id,
    studentName: student.fullName,
    bookId,
    copyId: copy.id,
    state: 'RESERVED',
    createdAt: now.toISOString(),
    expiresAt: hoursFrom(now, policy.holdHours),
  };
  return { ok: true, state: { ...state, circulation: [record, ...state.circulation] }, record };
}

export function checkout(state: LibraryState, id: string, now = new Date()): Result {
  const record = state.circulation.find((r) => r.id === id);
  if (!record || record.state !== 'RESERVED')
    return { ok: false, error: 'Esta reserva já foi atendida ou não está mais disponível.' };
  if (!isActive(record, now))
    return {
      ok: false,
      error: 'O prazo desta reserva terminou. Peça ao aluno para reservar novamente.',
    };
  const copy = state.copies.find((c) => c.id === record.copyId);
  if (!copy || copy.condition !== 'GOOD')
    return { ok: false, error: 'O exemplar está indisponível. Confira o acervo antes da entrega.' };
  const updated: Circulation = {
    ...record,
    state: 'BORROWED',
    dueAt: hoursFrom(now, policy.loanDays * 24),
  };
  return {
    ok: true,
    state: { ...state, circulation: state.circulation.map((r) => (r.id === id ? updated : r)) },
    record: updated,
  };
}

export function cancel(state: LibraryState, id: string): Result {
  const record = state.circulation.find((r) => r.id === id);
  if (!record || record.studentId !== student.id || record.state !== 'RESERVED')
    return { ok: false, error: 'Não foi possível cancelar esta reserva.' };
  return {
    ok: true,
    state: {
      ...state,
      circulation: state.circulation.map((r) => (r.id === id ? { ...r, state: 'CANCELED' } : r)),
    },
  };
}

export function returnBook(state: LibraryState, id: string, damaged = false): Result {
  const record = state.circulation.find((r) => r.id === id);
  if (!record || record.state !== 'BORROWED')
    return { ok: false, error: 'Este empréstimo já foi devolvido ou não foi encontrado.' };
  return {
    ok: true,
    state: {
      copies: state.copies.map((c) =>
        c.id === record.copyId && damaged ? { ...c, condition: 'DAMAGED' } : c,
      ),
      circulation: state.circulation.map((r) => (r.id === id ? { ...r, state: 'RETURNED' } : r)),
    },
  };
}

export function findByCode(state: LibraryState, value: string) {
  const code = value.trim().toUpperCase();
  return state.circulation.find(
    (r) => r.code === code && (r.state === 'RESERVED' || r.state === 'BORROWED'),
  );
}
