import type {
  Book,
  Circulation,
  Copy,
  ImportResult,
  Invite,
  NewBook,
  Notice,
  NoticeKind,
  Person,
  Policy,
  StaffMember,
  StudentRow,
} from '../domain/types';
import { apiBase, canChooseServer } from './server';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const storageKey = 'estantegil.session';
let token: string | null = readToken();

function readToken() {
  try {
    return sessionStorage.getItem(storageKey);
  } catch {
    return null;
  }
}
export function setToken(next: string | null) {
  token = next;
  try {
    if (next) sessionStorage.setItem(storageKey, next);
    else sessionStorage.removeItem(storageKey);
  } catch {
    // Sem armazenamento (janela privada): a sessão vale só até recarregar.
  }
}
export const hasToken = () => token !== null;

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const base = apiBase();
  if (!base && canChooseServer())
    throw new ApiError('Informe o endereço do servidor da biblioteca para continuar.', 0);
  let response: Response;
  try {
    response = await fetch(`${base}/api${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'Não foi possível falar com o servidor. Verifique a conexão e tente de novo.',
      0,
    );
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && token && !path.startsWith('/auth/')) setToken(null);
    throw new ApiError(
      data?.error ?? 'Algo deu errado. Tente novamente em instantes.',
      response.status,
    );
  }
  return data as T;
}

type Session = { token: string; user: Person };

export const api = {
  async login(email: string, password: string) {
    const session = await request<Session>('POST', '/auth/login', { email, password });
    setToken(session.token);
    return session.user;
  },
  firstAccess: (registration: string, birthDate: string) =>
    request<{ firstName: string }>('POST', '/auth/first-access', { registration, birthDate }),
  async register(registration: string, birthDate: string, email: string, password: string) {
    const session = await request<Session>('POST', '/auth/register', {
      registration,
      birthDate,
      email,
      password,
    });
    setToken(session.token);
    return session.user;
  },
  forgotPassword: (email: string) =>
    request<{ message: string }>('POST', '/auth/forgot-password', { email }),
  resetWithToken: (token: string, password: string) =>
    request<void>('POST', '/auth/reset-with-token', { token, password }),
  resetPassword: (registration: string, birthDate: string, password: string) =>
    request<void>('POST', '/auth/reset-password', { registration, birthDate, password }),
  /** Esquece o token na hora e revoga a sessão com ele, sem atrapalhar um novo login. */
  async logout() {
    const current = token;
    setToken(null);
    if (!current) return;
    await fetch(`${apiBase()}/api/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${current}` },
    }).catch(() => undefined);
  },
  me: () => request<Person>('GET', '/me'),
  policy: () => request<Policy>('GET', '/policy'),
  books: () => request<Book[]>('GET', '/books'),
  mine: () => request<Circulation[]>('GET', '/loans/mine'),
  reserve: (bookId: string) => request<Circulation>('POST', '/reservations', { bookId }),
  cancel: (id: string) => request<void>('DELETE', `/reservations/${id}`),
  holds: () => request<Circulation[]>('GET', '/service/holds'),
  loans: () => request<Circulation[]>('GET', '/service/loans'),
  lookup: (code: string) =>
    request<Circulation>('GET', `/service/lookup?code=${encodeURIComponent(code)}`),
  checkout: (id: string) => request<Circulation>('POST', `/service/circulation/${id}/checkout`),
  copies: (bookId: string) => request<Copy[]>('GET', `/admin/books/${bookId}/copies`),
  createBook: (book: NewBook) =>
    request<{ id: string; copies: number }>('POST', '/admin/books', book),
  addCopy: (bookId: string) => request<Copy>('POST', `/admin/books/${bookId}/copies`),
  setCondition: (copyId: string, condition: Copy['condition']) =>
    request<Copy>('POST', `/admin/copies/${copyId}/condition`, { condition }),
  students: (query: string, classroom: string, page: number) =>
    request<{ total: number; matched: number; classrooms: string[]; items: StudentRow[] }>(
      'GET',
      `/admin/students?q=${encodeURIComponent(query)}&classroom=${encodeURIComponent(classroom)}&page=${page}`,
    ),
  importStudents: (csv: string, apply: boolean) =>
    request<ImportResult>('POST', `/admin/students/import?apply=${apply}`, { csv }),
  setActive: (personId: string, active: boolean) =>
    request<{ id: string; active: boolean }>('POST', `/admin/people/${personId}/active`, {
      active,
    }),
  staffMembers: () => request<StaffMember[]>('GET', '/admin/staff'),
  createStaff: (name: string, email: string, role: StaffMember['role']) =>
    request<Invite>('POST', '/admin/staff', { name, email, role }),
  reinvite: (personId: string) => request<Invite>('POST', `/admin/staff/${personId}/invite`),
  notices: () => request<Notice[]>('GET', '/notices'),
  publishNotice: (kind: NoticeKind, title: string, body: string) =>
    request<Notice>('POST', '/notices', { kind, title, body }),
  removeNotice: (id: string) => request<void>('DELETE', `/notices/${id}`),
  returnBook: (id: string, damaged: boolean) =>
    request<Circulation>('POST', `/service/circulation/${id}/return`, { damaged }),
};
