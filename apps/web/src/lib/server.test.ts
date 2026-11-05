import { afterEach, describe, expect, it, vi } from 'vitest';

const native = vi.hoisted(() => ({ value: false }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => native.value } }));

const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => void store.set(key, value),
});

const { apiBase, canChooseServer, chooseServer } = await import('./server');

afterEach(() => {
  native.value = false;
  store.clear();
});

describe('endereço da API', () => {
  it('no site usa a mesma origem e não pede servidor', () => {
    expect(apiBase()).toBe('');
    expect(canChooseServer()).toBe(false);
  });
  it('no app sem endereço embutido usa o servidor escolhido, só com http ou https', () => {
    native.value = true;
    expect(canChooseServer()).toBe(true);
    expect(chooseServer('ftp://exemplo')).toContain('http://');
    expect(chooseServer('não é url')).toContain('endereço completo');
    expect(chooseServer(' http://192.168.0.10:8080/qualquer/caminho ')).toBeNull();
    expect(apiBase()).toBe('http://192.168.0.10:8080');
  });
});
