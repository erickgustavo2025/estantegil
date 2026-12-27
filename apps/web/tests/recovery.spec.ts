import { test, expect, type Page } from '@playwright/test';

// Falhas do servidor e da sessão, com a API simulada no navegador.
const marina = {
  id: 'p1',
  name: 'Marina Oliveira',
  initials: 'MO',
  detail: '2º ano A',
  role: 'STUDENT',
};
const book = {
  id: 'dom-casmurro',
  title: 'Dom Casmurro',
  author: 'Machado de Assis',
  category: 'Literatura brasileira',
  description: 'Bentinho conta a própria história.',
  year: 1899,
  pages: 256,
  cover: null,
  recommendation: null,
  available: true,
};
type Reply = { status: number; body?: unknown };

/** Responde a API inteira. Mude `api['/rota']` durante o teste para simular a falha. */
async function fakeApi(page: Page) {
  const api: Record<string, Reply> = {
    '/me': { status: 200, body: marina },
    '/policy': { status: 200, body: { maxActive: 2, loanDays: 7, holdHours: 24 } },
    '/books': { status: 200, body: [book] },
    '/loans/mine': { status: 200, body: [] },
    '/loans/canceled': { status: 200, body: [] },
    '/notices': { status: 200, body: [] },
    '/auth/login': { status: 200, body: { token: 'novo', user: marina } },
    '/auth/logout': { status: 204 },
  };
  await page.route('**/api/**', async (route) => {
    const { status, body } = api[new URL(route.request().url()).pathname.replace('/api', '')] ?? {
      status: 404,
      body: { error: 'Não encontrado.' },
    };
    await route.fulfill(status === 204 ? { status } : { status, json: body ?? {} });
  });
  return api;
}
async function openAccount(page: Page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('teste')) {
      sessionStorage.setItem('teste', '1');
      sessionStorage.setItem('estantegil.session', 'antigo');
    }
  });
}
const catalog = (page: Page) => page.getByRole('heading', { name: /Sua próxima história/ });
const login = (page: Page) => page.getByRole('heading', { name: 'Entrar no EstanteGil' });

test('recarregar com o servidor dormindo não derruba a conta', async ({ page }) => {
  await openAccount(page);
  const api = await fakeApi(page);
  api['/me'] = { status: 502 };
  await page.goto('/');
  await expect(page.getByText('Acordando o servidor')).toBeVisible();
  await expect(login(page)).toHaveCount(0);
  api['/me'] = { status: 200, body: marina };
  await expect(catalog(page)).toBeVisible({ timeout: 10_000 });
});

test('quando o servidor não volta, a pessoa tenta de novo e continua na conta', async ({
  page,
}) => {
  await page.clock.install();
  await openAccount(page);
  const api = await fakeApi(page);
  api['/me'] = { status: 502 };
  await page.goto('/');
  await expect(page.getByText('Acordando o servidor')).toBeVisible();
  for (let i = 0; i < 32; i++) await page.clock.runFor(3_000);
  await expect(page.getByRole('alert')).toContainText('O servidor não respondeu');
  api['/me'] = { status: 200, body: marina };
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(catalog(page)).toBeVisible();
});

test('sem internet, a conta fica guardada e dá para trocar', async ({ page }) => {
  await openAccount(page);
  await fakeApi(page);
  await page.route('**/api/me', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Não foi possível falar com o servidor');
  await page.getByRole('button', { name: 'Entrar com outra conta' }).click();
  await expect(login(page)).toBeVisible();
});

test('a entrada avisa que o servidor está acordando', async ({ page }) => {
  const api = await fakeApi(page);
  api['/policy'] = { status: 503 };
  await page.goto('/');
  await expect(login(page)).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Acordando o servidor');
  api['/policy'] = { status: 401, body: { error: 'Entre na sua conta para continuar.' } };
  await expect(page.getByText('Acordando o servidor')).toHaveCount(0, { timeout: 10_000 });
});

test('sessão encerrada no meio do uso volta para a entrada e fecha a janela', async ({ page }) => {
  await openAccount(page);
  const api = await fakeApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true }).click();
  const ended = { status: 401, body: { error: 'Entre na sua conta para continuar.' } };
  api['/reservations'] = ended;
  await page.getByRole('button', { name: 'Reservar livro', exact: true }).click();
  await expect(login(page)).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Sua sessão terminou');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByLabel('E-mail').fill('marina@exemplo.com');
  await page.getByLabel('Senha', { exact: true }).fill('senha-segura-1');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(catalog(page)).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  api['/notices'] = ended;
  await page.getByRole('button', { name: 'Avisos' }).first().click();
  await expect(page.getByRole('status')).toContainText('Sua sessão terminou');
});

test('sessão da equipe encerrada também volta para a entrada', async ({ page }) => {
  await openAccount(page);
  const api = await fakeApi(page);
  api['/me'] = { status: 200, body: { ...marina, role: 'LIBRARIAN' } };
  api['/service/holds'] = { status: 200, body: [] };
  api['/service/loans'] = { status: 200, body: [] };
  await page.goto('/');
  await page.getByRole('button', { name: 'Atendimento' }).first().click();
  api['/service/lookup'] = { status: 401, body: { error: 'Entre na sua conta para continuar.' } };
  await page.getByLabel('Código da reserva ou empréstimo').fill('EG-ABC');
  await page.getByRole('button', { name: 'Buscar código' }).click();
  await expect(page.getByRole('status')).toContainText('Sua sessão terminou');
});

test('o comprovante aparece mesmo se a estante não atualizar', async ({ page }) => {
  await openAccount(page);
  const api = await fakeApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true }).click();
  const record = {
    id: 'r1',
    code: 'EG-TESTE123',
    bookId: book.id,
    state: 'RESERVED',
    createdAt: '2026-12-27T12:00:00Z',
    expiresAt: '2026-12-28T12:00:00Z',
    dueAt: null,
  };
  api['/reservations'] = { status: 201, body: record };
  api['/loans/mine'] = { status: 500, body: { error: 'Algo deu errado.' } };
  await page.getByRole('button', { name: 'Reservar livro', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Reserva feita!' })).toBeVisible();
  await expect(page.locator('.reservation-code')).toHaveText('EG-TESTE123');
  await page.getByRole('button', { name: 'Entendi, até a biblioteca' }).click();
  await expect(page.getByRole('alert')).toContainText('Sua estante pode estar desatualizada');
  await expect(page.getByRole('button', { name: 'Ver comprovante' })).toBeVisible();

  api['/loans/mine'] = { status: 200, body: [record] };
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ver comprovante' })).toBeVisible();
});

async function savePassword(page: Page, label: string, button: string) {
  await page.getByLabel(label, { exact: true }).fill('nova-senha-44');
  await page.getByLabel('Repita a senha').fill('nova-senha-44');
  await page.getByRole('button', { name: button }).click();
}

test('o link de senha abre mesmo com outra conta aberta', async ({ page }) => {
  await openAccount(page);
  const api = await fakeApi(page);
  api['/auth/reset-with-token'] = { status: 204 };
  await page.goto('/?redefinir=codigo-de-teste');
  await expect(page.getByRole('heading', { name: 'Escolha sua nova senha' })).toBeVisible();
  await expect(page.getByText('A conta de Marina Oliveira está aberta aqui')).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await savePassword(page, 'Nova senha', 'Salvar nova senha');
  await expect(login(page)).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Senha atualizada');
  await page.reload();
  await expect(login(page)).toBeVisible();
});

test('quem desiste do link volta para a conta aberta', async ({ page }) => {
  await openAccount(page);
  await fakeApi(page);
  await page.goto('/?redefinir=codigo-de-teste');
  await page.getByRole('button', { name: 'Voltar para a conta aberta' }).click();
  await expect(catalog(page)).toBeVisible();
});

test('o convite da equipe dá boas-vindas, com e sem conta aberta', async ({ page }) => {
  const api = await fakeApi(page);
  api['/auth/reset-with-token'] = { status: 204 };
  await page.goto('/?convite=codigo-de-teste');
  await expect(page.getByText('BOAS-VINDAS À EQUIPE')).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await savePassword(page, 'Senha', 'Criar senha');
  await expect(page.getByRole('status')).toContainText('Senha criada');

  await openAccount(page);
  await page.goto('/?convite=codigo-de-teste');
  await expect(page.getByRole('heading', { name: 'Crie sua senha' })).toBeVisible();
  await expect(page.getByText('A conta de Marina Oliveira está aberta aqui')).toBeVisible();
});

test('a estante avisa quando a biblioteca cancelou a reserva', async ({ page }) => {
  await openAccount(page);
  const api = await fakeApi(page);
  api['/loans/canceled'] = {
    status: 200,
    body: [{ id: 'r9', bookId: book.id, canceledAt: '2026-12-27T12:00:00Z' }],
  };
  await page.goto('/');
  await page.getByRole('button', { name: 'Minha estante' }).first().click();
  await expect(page.getByRole('status')).toContainText('Sua reserva de Dom Casmurro foi cancelada');
  await page.getByRole('button', { name: 'Ver o livro' }).click();
  await expect(page.getByRole('dialog')).toContainText('Dom Casmurro');
});

test('marcar um exemplar reservado como danificado pede confirmação', async ({ page }) => {
  await openAccount(page);
  const api = await fakeApi(page);
  api['/me'] = { status: 200, body: { ...marina, role: 'LIBRARIAN' } };
  api['/service/holds'] = { status: 200, body: [] };
  api['/service/loans'] = { status: 200, body: [] };
  const copy = { id: 'dom-casmurro-01', condition: 'GOOD', status: 'RESERVED' };
  const broken = { ...copy, condition: 'DAMAGED', status: 'DAMAGED' };
  api['/admin/books/dom-casmurro/copies'] = { status: 200, body: [copy] };
  api['/admin/copies/dom-casmurro-01/condition'] = {
    status: 200,
    body: { ...broken, reservation: 'CANCELED' },
  };
  let sent = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('/condition')) sent++;
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Acervo' }).first().click();
  await page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Marcar como danificado' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Este exemplar está reservado');
  await dialog.getByRole('button', { name: 'Desistir' }).click();
  await expect(dialog.getByRole('alert')).toHaveCount(0);
  expect(sent).toBe(0);

  await dialog.getByRole('button', { name: 'Marcar como danificado' }).click();
  api['/admin/books/dom-casmurro/copies'] = { status: 200, body: [broken] };
  await expect(dialog.getByRole('button', { name: 'Marcar mesmo assim' })).toBeInViewport({
    ratio: 1,
  });
  await page.screenshot({ path: test.info().outputPath('exemplar.png') });
  await dialog.getByRole('button', { name: 'Marcar mesmo assim' }).click();
  await expect(dialog.getByRole('status')).toContainText('A reserva foi cancelada');
  expect(sent).toBe(1);
});
