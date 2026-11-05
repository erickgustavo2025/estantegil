import { Capacitor } from '@capacitor/core';

/**
 * Onde a API está. No site, é a mesma origem (/api). No app Android, vem do build
 * (VITE_API_URL) ou, num APK de teste sem endereço embutido, do que a pessoa informar.
 */
const storageKey = 'estantegil.server';
const built = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export const isNative = () => Capacitor.isNativePlatform();
export const canChooseServer = () => isNative() && !built;

export function apiBase() {
  if (built) return built;
  if (!isNative()) return '';
  try {
    return localStorage.getItem(storageKey) ?? '';
  } catch {
    return '';
  }
}

/** Valida e guarda o endereço. Devolve uma mensagem de erro, ou null se deu certo. */
export function chooseServer(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return 'Digite o endereço completo, como http://192.168.0.10:8080.';
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:')
    return 'O endereço precisa começar com http:// ou https://.';
  try {
    localStorage.setItem(storageKey, url.origin);
  } catch {
    return 'Não foi possível guardar o endereço neste aparelho.';
  }
  return null;
}
