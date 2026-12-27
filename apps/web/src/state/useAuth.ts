import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, hasToken, onSessionEnded, setToken } from '../lib/api';
import type { Person } from '../domain/types';

type Outcome<T = object> = ({ ok: true } & T) | { ok: false; error: string };

async function attempt<T>(run: () => Promise<T>): Promise<Outcome<{ value: T }>> {
  try {
    return { ok: true, value: await run() };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof ApiError ? error.message : 'Algo deu errado. Tente novamente.',
    };
  }
}

export function useAuth() {
  const [user, setUser] = useState<Person | null>(null);
  const [restoring, setRestoring] = useState(hasToken());
  const [restoreError, setRestoreError] = useState('');
  const [ended, setEnded] = useState(false);

  useEffect(
    () =>
      onSessionEnded(() => {
        setUser(null);
        setEnded(true);
      }),
    [],
  );

  /** Volta para a conta aberta antes de recarregar. Só a recusa do servidor (401) encerra a sessão. */
  const restore = useCallback(async () => {
    setRestoreError('');
    try {
      setUser(await api.me());
      setRestoring(false);
    } catch (error) {
      if (hasToken())
        setRestoreError(
          error instanceof ApiError ? error.message : 'Algo deu errado. Tente novamente.',
        );
      else setRestoring(false);
    }
  }, []);
  useEffect(() => {
    if (hasToken()) void restore();
  }, [restore]);

  async function enter(run: () => Promise<Person>): Promise<Outcome<{ person: Person }>> {
    const result = await attempt(run);
    if (!result.ok) return result;
    setEnded(false);
    setUser(result.value);
    return { ok: true, person: result.value };
  }
  return {
    user,
    restoring,
    restoreError,
    restore,
    /** A sessão acabou sem a pessoa pedir para sair. */
    ended,
    /** Desiste da conta aberta e mostra o login. */
    forget() {
      setToken(null);
      setRestoreError('');
      setRestoring(false);
    },
    signIn: (email: string, password: string) => enter(() => api.login(email, password)),
    signUp: (registration: string, birthDate: string, email: string, password: string) =>
      enter(() => api.register(registration, birthDate, email, password)),
    async verifyFirstAccess(registration: string, birthDate: string) {
      const result = await attempt(() => api.firstAccess(registration, birthDate));
      return result.ok ? { ok: true as const, firstName: result.value.firstName } : result;
    },
    async recover(registration: string, birthDate: string, password: string) {
      const result = await attempt(() => api.resetPassword(registration, birthDate, password));
      return result.ok ? { ok: true as const } : result;
    },
    async requestReset(email: string) {
      const result = await attempt(() => api.forgotPassword(email));
      return result.ok ? { ok: true as const, message: result.value.message } : result;
    },
    async resetWithToken(token: string, password: string) {
      const result = await attempt(() => api.resetWithToken(token, password));
      return result.ok ? { ok: true as const } : result;
    },
    async signOut() {
      // A tela sai na hora; o pedido para revogar a sessão termina em segundo plano.
      setEnded(false);
      setUser(null);
      await attempt(() => api.logout());
    },
  };
}
export type AuthModel = ReturnType<typeof useAuth>;
