import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, hasToken, setToken } from './api';

function reply(status: number, body?: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    }),
  );
}

afterEach(() => {
  setToken(null);
  vi.unstubAllGlobals();
});

describe('cliente da API', () => {
  it('guarda o token ao entrar e o envia nas chamadas seguintes', async () => {
    reply(200, { token: 'abc', user: { id: '1', name: 'Marina', role: 'STUDENT' } });
    await api.login('m@e.co', 'senha-segura-1');
    expect(hasToken()).toBe(true);
    reply(200, []);
    await api.books();
    const init = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(init.headers.Authorization).toBe('Bearer abc');
  });
  it('repassa a mensagem do servidor e esquece o token quando a sessão expira', async () => {
    setToken('velho');
    reply(401, { error: 'Entre na sua conta para continuar.' });
    await expect(api.books()).rejects.toMatchObject({
      message: 'Entre na sua conta para continuar.',
      status: 401,
    });
    expect(hasToken()).toBe(false);
  });
  it('não apaga o token quando o login falha', async () => {
    setToken('valido');
    reply(401, { error: 'E-mail ou senha incorretos.' });
    await expect(api.login('a@b.co', 'errada-123')).rejects.toBeInstanceOf(ApiError);
    expect(hasToken()).toBe(true);
  });
  it('sair esquece o token na hora e não apaga um login feito em seguida', async () => {
    setToken('antigo');
    let finish: (value: unknown) => void = () => undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => new Promise((resolve) => (finish = resolve))),
    );
    const leaving = api.logout();
    expect(hasToken()).toBe(false);
    const init = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(init.headers.Authorization).toBe('Bearer antigo');
    setToken('novo');
    finish({ ok: true, status: 204, json: async () => null });
    await leaving;
    expect(hasToken()).toBe(true);
  });
  it('explica falha de rede sem expor detalhes técnicos', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(api.books()).rejects.toMatchObject({ status: 0 });
  });
});
