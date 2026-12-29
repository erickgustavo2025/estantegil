import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, Smartphone } from 'lucide-react';

type Info = { size: number; sha256: string; updated: string };

export const APK_URL = '/app/EstanteGil.apk';
export const isDownloadPage = () => window.location.pathname.replace(/\/+$/, '') === '/baixar';

const steps = [
  'Toque em “Baixar o app” e aguarde o arquivo terminar de baixar.',
  'Abra o arquivo EstanteGil.apk, na notificação ou na pasta Downloads.',
  'Se o Android pedir, permita instalar apps desta fonte e volte para continuar.',
  'Se o Play Protect avisar, toque em “Mais detalhes” e depois em “Instalar mesmo assim”.',
  'Abra o EstanteGil e entre com o e-mail e a senha da sua conta.',
];

export function DownloadPage() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [info, setInfo] = useState<Info | null>(null);

  useEffect(() => {
    headingRef.current?.focus();
    fetch('/app/app.json')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: Info | null) => {
        if (data && typeof data.size === 'number') setInfo(data);
      })
      .catch(() => undefined);
  }, []);

  return (
    <main id="main" className="auth-layout">
      <section className="auth-hero" aria-hidden="true">
        <div className="auth-hero-copy">
          <p>A biblioteca da escola, agora no seu celular.</p>
          <span>ETE Adv. José David Gil Rodrigues</span>
        </div>
      </section>
      <section className="auth-panel" aria-labelledby="download-title">
        <div className="auth-card">
          <div className="auth-brand">
            <img src="/brand/estantegil.webp" alt="" />
            <strong>
              Estante<span>Gil</span>
            </strong>
          </div>
          <p className="eyebrow">APP PARA ANDROID</p>
          <h1 id="download-title" ref={headingRef} tabIndex={-1}>
            Baixe o aplicativo
          </h1>
          <p className="intro">
            Reserve livros e acompanhe suas retiradas pelo celular. Funciona em aparelhos Android.
          </p>
          <a className="button primary wide" href={APK_URL} download="EstanteGil.apk">
            <Download size={18} aria-hidden="true" />
            Baixar o app
            {info ? ` (${(info.size / 1_000_000).toFixed(1).replace('.', ',')} MB)` : ''}
          </a>
          <h2 className="download-subtitle">
            <Smartphone size={18} aria-hidden="true" />
            Como instalar
          </h2>
          <ol className="download-steps">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="download-note">
            O app ainda é uma versão de teste e não vem da loja do Google, por isso o Android pede
            essas confirmações. No iPhone, use o site no navegador.
          </p>
          {info && (
            <details className="download-check">
              <summary>Conferir o arquivo</summary>
              <p>
                Atualizado em {info.updated.split('-').reverse().join('/')}. SHA-256:
                <code>{info.sha256}</code>
              </p>
            </details>
          )}
          <div className="auth-links">
            <a className="text-button" href="/">
              <ArrowLeft size={16} aria-hidden="true" />
              Voltar para o login
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
