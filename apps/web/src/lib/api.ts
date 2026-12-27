import type {
  Book,
  CanceledHold,
  Circulation,
  ConditionResult,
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
import { setServerStatus } from './serverStatus';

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

let sessionEnded = () => {};
/** Avisa quando o servidor recusa a sessão aberta: ela venceu ou a conta foi desativada. */
export function onSessionEnded(listener: () => void) {
  sessionEnded = listener;
  return () => {
    sessionEnded = () => {};
  };
}

const SLOW_MS = 4_000;
const RETRY_MS = 3_000;
const LIMIT_MS = 90_000;
/** Respostas de quem está na frente da API quando ela dorme ou reinicia. */
const asleep = (status: number) => status === 502 || status === 503 || status === 504;

/**
 * Faz o pedido e avisa a tela quando a resposta demora. A leitura se repete sozinha até o limite.
 * O que altera dados vai uma vez só, porque o servidor pode ter gravado antes de a resposta se perder.
 */
async function send(url: string, init: RequestInit): Promise<Response> {
  const reading = init.method === 'GET';
  const deadline = Date.now() + LIMIT_MS;
  const slow = setTimeout(() => setServerStatus('waking'), SLOW_MS);
  try {
    for (;;) {
      const response = await fetch(
        url,
        reading ? { ...init, signal: AbortSignal.timeout(deadline - Date.now()) } : init,
      );
      if (!asleep(response.status)) {
        setServerStatus('ok');
        return response;
      }
      if (!reading) {
        void wake();
        throw new ApiError(
          'O servidor está acordando. Aguarde um instante, confira se deu certo e tente de novo.',
          response.status,
        );
      }
      if (Date.now() + RETRY_MS >= deadline) {
        setServerStatus('down');
        throw new ApiError('O servidor não respondeu. Tente de novo.', response.status);
      }
      setServerStatus('waking');
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
    setServerStatus(timedOut ? 'down' : 'ok');
    throw new ApiError(
      timedOut
        ? 'O servidor não respondeu. Tente de novo.'
        : 'Não foi possível falar com o servidor. Verifique a conexão e tente de novo.',
      0,
    );
  } finally {
    clearTimeout(slow);
  }
}

let waking: Promise<void> | null = null;
/** Acorda a API antes de a pessoa precisar dela. Qualquer resposta serve, até "entre na sua conta". */
export function wake() {
  if (!apiBase() && canChooseServer()) return Promise.resolve();
  waking ??= send(`${apiBase()}/api/policy`, { method: 'GET' })
    .then(
      () => undefined,
      () => undefined,
    )
    .finally(() => {
      waking = null;
    });
  return waking;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const base = apiBase();
  if (!base && canChooseServer())
    throw new ApiError('Informe o endereço do servidor da biblioteca para continuar.', 0);
  const sent = token;
  const response = await send(`${base}/api${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(sent ? { Authorization: `Bearer ${sent}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // Uma resposta atrasada da conta anterior não pode derrubar quem acabou de entrar.
    if (response.status === 401 && sent && sent === token && !path.startsWith('/auth/')) {
      setToken(null);
      sessionEnded();
    }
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
  canceled: () => request<CanceledHold[]>('GET', '/loans/canceled'),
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
    request<ConditionResult>('POST', `/admin/copies/${copyId}/condition`, { condition }),
  students: (query: string) =>
    request<{ total: number; items: StudentRow[] }>(
      'GET',
      `/admin/students?q=${encodeURIComponent(query)}`,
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
