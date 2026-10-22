import { test, expect } from '@playwright/test';

test('aluno reserva e equipe confirma pelo código manual e recebe devolução', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  await page.screenshot({ path: testInfo.outputPath('catalog.png'), fullPage: true });
  await page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true }).click();
  await page.getByRole('button', { name: 'Reservar livro', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Reserva feita!' })).toBeVisible();
  const code = await page.locator('.reservation-code').innerText();
  await expect(page.locator('.qr-area svg')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('reservation.png') });
  await page.getByRole('button', { name: 'Entendi, até a biblioteca' }).click();
  await page.getByRole('button', { name: 'Ver como equipe' }).click();
  await page.screenshot({ path: testInfo.outputPath('service.png'), fullPage: true });
  await page.getByLabel('Código da reserva ou empréstimo').fill(code);
  await page.getByRole('button', { name: 'Buscar código' }).click();
  await expect(page.getByRole('heading', { name: 'Conferir retirada' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar retirada' }).click();
  await expect(page.getByRole('status')).toContainText('Retirada registrada');
  await page.getByRole('button', { name: /Devoluções/ }).click();
  await page.getByRole('button', { name: /Marina Oliveira Dom Casmurro/ }).click();
  await page.getByRole('button', { name: 'Registrar devolução' }).click();
  await expect(page.getByRole('status')).toContainText('Devolução registrada');
  await page.getByRole('button', { name: 'Ver como aluno' }).click();
  await expect(page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true })).toContainText(
    'Disponível',
  );
});

test('busca sem resultados pode ser limpa e diálogo responde a Escape', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox').fill('livro-que-nao-existe');
  await expect(page.getByText('Essa leitura ainda não apareceu')).toBeVisible();
  await page.getByRole('button', { name: 'Limpar busca', exact: true }).click();
  await expect(page.getByRole('searchbox')).toBeFocused();
  await page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true })).toBeFocused();
});

test('código inválido preserva valor e informa recuperação', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ver como equipe' }).click();
  const input = page.getByLabel('Código da reserva ou empréstimo');
  await input.fill('INVALIDO');
  await page.getByRole('button', { name: 'Buscar código' }).click();
  await expect(page.getByRole('alert')).toContainText('Código não encontrado');
  await expect(input).toHaveValue('INVALIDO');
  await expect(input).toBeFocused();
  await page.getByRole('button', { name: 'Escanear QR code' }).click();
  await expect(page.getByRole('dialog')).toContainText('Nesta prévia');
  await page.getByRole('button', { name: 'Usar código manual' }).click();
  await expect(input).toBeFocused();
});

test('catálogo não cria rolagem horizontal', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
