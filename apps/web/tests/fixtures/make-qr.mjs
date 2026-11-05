// Uso (em apps/web): node tests/fixtures/make-qr.mjs EG-LUIZA1 tests/fixtures/qr-eg-luiza1.mjpeg
// Gera um quadro JPEG com o QR de uma reserva, para a câmera falsa do Chromium nos testes.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QRCodeSVG } from 'qrcode.react';
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const [code, out] = process.argv.slice(2);
const svg = renderToStaticMarkup(
  createElement(QRCodeSVG, { value: code, size: 300, level: 'M', marginSize: 4 }),
);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 640, height: 480 } });
await page.setContent(
  `<body style="margin:0;display:grid;place-items:center;height:100vh;background:#fff">${svg}</body>`,
);
writeFileSync(out, await page.screenshot({ type: 'jpeg', quality: 90 }));
await browser.close();
