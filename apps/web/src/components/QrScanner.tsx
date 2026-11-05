import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { CameraOff, Keyboard } from 'lucide-react';

/** Formato dos códigos de reserva: o QR só serve se trouxer um deles. */
export const reservationCode = /^EG-[A-Z0-9]{4,12}$/;
const maxWidth = 640;

type Status = 'starting' | 'scanning' | 'denied' | 'unavailable';

/**
 * Lê o QR do comprovante pela câmera (site em HTTPS ou localhost, e o app Android).
 * Ler o código só localiza a reserva: a entrega continua sendo confirmada pela equipe.
 */
export function QrScanner({
  onCode,
  onManual,
}: {
  onCode: (code: string) => void;
  onManual: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>('starting');
  const done = useRef(onCode);
  done.current = onCode;

  useEffect(() => {
    let stream: MediaStream | null = null;
    let frame = 0;
    let stopped = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unavailable');
      return;
    }
    function scan() {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (stopped || !video || !canvas) return;
      if (video.readyState >= video.HAVE_ENOUGH_DATA && video.videoWidth) {
        const scale = Math.min(1, maxWidth / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (context) {
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          const image = context.getImageData(0, 0, canvas.width, canvas.height);
          const found = jsQR(image.data, image.width, image.height, {
            inversionAttempts: 'attemptBoth',
          });
          const value = found?.data.trim().toUpperCase();
          if (value && reservationCode.test(value)) {
            stopped = true;
            stream?.getTracks().forEach((track) => track.stop());
            done.current(value);
            return;
          }
        }
      }
      frame = requestAnimationFrame(scan);
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then(async (media) => {
        if (stopped) {
          media.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = media;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = media;
        await video.play().catch(() => undefined);
        setStatus('scanning');
        frame = requestAnimationFrame(scan);
      })
      .catch((error: unknown) => {
        if (stopped) return;
        setStatus(
          error instanceof DOMException && error.name === 'NotAllowedError'
            ? 'denied'
            : 'unavailable',
        );
      });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  if (status === 'denied' || status === 'unavailable') {
    return (
      <div className="scanner-placeholder" role="status">
        <CameraOff size={56} strokeWidth={1.3} aria-hidden="true" />
        <h3>
          {status === 'denied' ? 'A câmera não foi liberada.' : 'Não conseguimos abrir a câmera.'}
        </h3>
        <p>
          {status === 'denied'
            ? 'Permita o acesso à câmera nas configurações do navegador ou do aparelho, ou digite o código do comprovante.'
            : 'Este aparelho ou navegador não ofereceu uma câmera. Digite o código do comprovante.'}
        </p>
        <button className="button primary wide" onClick={onManual}>
          <Keyboard size={18} aria-hidden="true" />
          Usar código manual
        </button>
      </div>
    );
  }
  return (
    <div className="scanner">
      <div className="scanner-view">
        <video ref={videoRef} muted playsInline aria-label="Imagem da câmera" />
        <span className="scanner-frame" aria-hidden="true" />
        {status === 'starting' && <span className="scanner-starting">Abrindo a câmera…</span>}
      </div>
      <canvas ref={canvasRef} hidden />
      <p className="scanner-help" role="status">
        Aponte a câmera para o QR do comprovante. Ler o código só localiza a reserva: confirme a
        entrega depois de conferir o aluno.
      </p>
      <button className="button secondary wide" onClick={onManual}>
        <Keyboard size={18} aria-hidden="true" />
        Digitar o código
      </button>
    </div>
  );
}
