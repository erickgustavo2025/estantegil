import { CloudOff, RefreshCw } from 'lucide-react';
import { useServerStatus } from '../lib/serverStatus';

/** Explica a demora do servidor. Com `onRetry`, também oferece tentar de novo quando ele não volta. */
export function ServerNotice({ onRetry }: { onRetry?: () => void }) {
  const status = useServerStatus();
  if (status === 'waking')
    return (
      <div className="feedback feedback-wait" role="status">
        <RefreshCw size={20} aria-hidden="true" />
        <span>Acordando o servidor… Ele descansa quando ninguém usa. Pode levar um minuto.</span>
      </div>
    );
  if (status === 'down' && onRetry)
    return (
      <div className="feedback feedback-error" role="alert">
        <CloudOff size={20} aria-hidden="true" />
        <span>O servidor não respondeu.</span>
        <button className="text-button" onClick={onRetry}>
          Tentar de novo
        </button>
      </div>
    );
  return null;
}
