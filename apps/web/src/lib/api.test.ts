import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, hasToken, onSessionEnded, setToken } from './api';
import { serverStatus, setServerStatus } from './serverStatus';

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
  setServerStatus('ok');
  vi.useRealTimers();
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
  it('avisa a tela quando a sessão acaba, mas ignora resposta atrasada da conta anterior', async () => {
    const ended = vi.fn();
    const stop = onSessionEnded(ended);
    setToken('antigo');
    let answer: (value: unknown) => void = () => undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => new Promise((resolve) => (answer = resolve))),
    );
    const late = api.books();
    setToken('novo');
    answer({ ok: false, status: 401, json: async () => ({ error: 'Entre na sua conta.' }) });
    await expect(late).rejects.toMatchObject({ status: 401 });
    expect(hasToken()).toBe(true);
    expect(ended).not.toHaveBeenCalled();
    reply(401, { error: 'Entre na sua conta.' });
    await expect(api.books()).rejects.toMatchObject({ status: 401 });
    expect(ended).toHaveBeenCalledOnce();
    stop();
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
  it('espera o servidor acordar e repete a leitura sozinho', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: false, status: 502 })
        .mockResolvedValueOnce({ ok: false, status: 503 })
        .mockResolvedValue({ ok: true, status: 200, json: async () => [] }),
    );
    const books = api.books();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(serverStatus()).toBe('waking');
    await vi.advanceTimersByTimeAsync(6_000);
    await expect(books).resolves.toEqual([]);
    expect(serverStatus()).toBe('ok');
  });
  it('desiste da leitura depois do limite', async () => {
    vi.useFakeTimers();
    reply(502);
    const failed = expect(api.books()).rejects.toMatchObject({ status: 502 });
    await vi.advanceTimersByTimeAsync(95_000);
    await failed;
    expect(serverStatus()).toBe('down');
    expect(vi.mocked(fetch).mock.calls.length).toBeLessThanOrEqual(30);
  });
  it('não repete o que altera dados', async () => {
    vi.useFakeTimers();
    reply(502);
    await expect(api.reserve('dom-casmurro')).rejects.toMatchObject({ status: 502 });
    const posts = vi.mocked(fetch).mock.calls.filter(([, init]) => init?.method === 'POST');
    expect(posts).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(95_000);
  });
  it('avisa quando a resposta demora, mesmo sem erro', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation(
          () =>
            new Promise((resolve) =>
              setTimeout(() => resolve({ ok: true, status: 200, json: async () => [] }), 9_000),
            ),
        ),
    );
    const books = api.books();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(serverStatus()).toBe('waking');
    await vi.advanceTimersByTimeAsync(5_000);
    await books;
    expect(serverStatus()).toBe('ok');
  });
});
