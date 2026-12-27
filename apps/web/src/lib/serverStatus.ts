import { useSyncExternalStore } from 'react';

/** `waking`: demorando ou acordando. `down`: não respondeu dentro do limite. */
export type ServerStatus = 'ok' | 'waking' | 'down';

let status: ServerStatus = 'ok';
const listeners = new Set<() => void>();

export const serverStatus = () => status;
export function setServerStatus(next: ServerStatus) {
  if (next === status) return;
  status = next;
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const useServerStatus = () => useSyncExternalStore(subscribe, serverStatus);
