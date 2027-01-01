import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ request }) => {
  const response = await request.post('/api/demo/reset', {
    headers: { 'X-Demo-Reset-Token': 'e2e-local' },
  });
  expect(response.status()).toBe(204);
});

const staff = { email: 'equipe@estantegil.test', password: 'biblioteca-demo-26' };
const student = { registration: '20260001', birth: '2009-03-14' };

async function signIn(page: Page, email: string, password: string) {
  await expect(page.getByRole('heading', { name: 'Entrar no EstanteGil' })).toBeVisible();
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}
async function firstAccess(page: Page) {
  await page.getByRole('button', { name: 'Primeiro acesso' }).click();
  await page.getByLabel('Matrícula').fill(student.registration);
  await page.getByLabel('Data de nascimento').fill(student.birth);
  await page.getByRole('button', { name: 'Confirmar dados' }).click();
  await page.getByLabel('E-mail').fill('marina@exemplo.com');
  await page.getByLabel('Senha', { exact: true }).fill('senha-segura-1');
  await page.getByLabel('Repita a senha').fill('senha-segura-1');
  await page.getByRole('button', { name: 'Criar acesso' }).click();
}

test('aluno reserva e equipe confirma pelo código manual e recebe devolução', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  await firstAccess(page);
  await expect(page.getByRole('heading', { name: /Sua próxima história/ })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('catalog.png'), fullPage: true });
  await page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true }).click();
  await page.getByRole('button', { name: 'Reservar livro', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Reserva feita!' })).toBeVisible();
  const code = await page.locator('.reservation-code').innerText();
  await expect(page.locator('.qr-area svg')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('reservation.png') });
  await page.getByRole('button', { name: 'Entendi, até a biblioteca' }).click();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await signIn(page, staff.email, staff.password);
  await page.screenshot({ path: testInfo.outputPath('service.png'), fullPage: true });
  await page.getByLabel('Código da reserva ou empréstimo').fill(code);
  await page.getByRole('button', { name: 'Buscar código' }).click();
  await expect(page.getByRole('heading', { name: 'Conferir retirada' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar retirada' }).click();
  await expect(page.getByRole('status')).toContainText('Retirada registrada');
  await page.getByRole('button', { name: /Devoluções/ }).click();
  await page.getByRole('button', { name: /Marina Oliveira.*Dom Casmurro/ }).click();
  await page.getByRole('button', { name: 'Registrar devolução' }).click();
  await expect(page.getByRole('status')).toContainText('Devolução registrada');
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await signIn(page, 'marina@exemplo.com', 'senha-segura-1');
  await expect(page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true })).toContainText(
    'Disponível',
  );
});

test('busca sem resultados pode ser limpa e diálogo responde a Escape', async ({ page }) => {
  await page.goto('/');
  await firstAccess(page);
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
  await signIn(page, staff.email, staff.password);
  const input = page.getByLabel('Código da reserva ou empréstimo');
  await input.fill('INVALIDO');
  await page.getByRole('button', { name: 'Buscar código' }).click();
  await expect(page.getByRole('alert')).toContainText('Código não encontrado');
  await expect(input).toHaveValue('INVALIDO');
  await expect(input).toBeFocused();
});

test('catálogo não cria rolagem horizontal', async ({ page }) => {
  await page.goto('/');
  await firstAccess(page);
  await expect(page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('sem login só aparece a entrada, e não há atalho para virar equipe', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Entrar no EstanteGil' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Ver como/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('senha errada mostra erro genérico e aluno nunca vê o atendimento', async ({ page }) => {
  await page.goto('/');
  await signIn(page, staff.email, 'senha-errada');
  await expect(page.getByRole('alert')).toContainText('E-mail ou senha incorretos');
  await page.getByRole('button', { name: 'Primeiro acesso' }).click();
  await page.getByLabel('Matrícula').fill(student.registration);
  await page.getByLabel('Data de nascimento').fill('2009-03-15');
  await page.getByRole('button', { name: 'Confirmar dados' }).click();
  await expect(page.getByRole('alert')).toContainText('Não conseguimos confirmar');
  await page.getByLabel('Data de nascimento').fill(student.birth);
  await page.getByRole('button', { name: 'Confirmar dados' }).click();
  await page.getByLabel('E-mail').fill('marina@exemplo.com');
  await page.getByLabel('Senha', { exact: true }).fill('senha-segura-1');
  await page.getByLabel('Repita a senha').fill('outra-senha-2');
  await page.getByRole('button', { name: 'Criar acesso' }).click();
  await expect(page.getByRole('alert')).toContainText('As senhas não são iguais');
  await page.getByLabel('Repita a senha').fill('senha-segura-1');
  await page.getByRole('button', { name: 'Criar acesso' }).click();
  await expect(page.getByRole('button', { name: 'Atendimento' })).toHaveCount(0);
  await expect(page.getByLabel('Código da reserva ou empréstimo')).toHaveCount(0);
});

test('recuperação de senha troca a senha e permite entrar', async ({ page }) => {
  await page.goto('/');
  await firstAccess(page);
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await page.getByRole('button', { name: 'Esqueci minha senha' }).click();
  await page.getByRole('button', { name: 'Usar matrícula e nascimento' }).click();
  await page.getByLabel('Matrícula').fill(student.registration);
  await page.getByLabel('Data de nascimento').fill(student.birth);
  await page.getByLabel('Nova senha', { exact: true }).fill('nova-senha-22');
  await page.getByLabel('Repita a senha').fill('nova-senha-22');
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(page.getByRole('status')).toContainText('Senha atualizada');
  await signIn(page, 'marina@exemplo.com', 'nova-senha-22');
  await expect(page.getByRole('heading', { name: /Sua próxima história/ })).toBeVisible();
});

test('a equipe lê o QR pela câmera e ainda confirma a entrega', async ({ page }) => {
  await page.goto('/');
  await signIn(page, staff.email, staff.password);
  await page.getByRole('button', { name: 'Escanear QR code' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Conferir retirada' })).toBeVisible({
    timeout: 15_000,
  });
  await expect(dialog).toContainText('Luiza Santos');
  await expect(dialog).toContainText('EG-LUIZA1');
  await dialog.getByRole('button', { name: 'Confirmar retirada' }).click();
  await expect(page.getByRole('status').first()).toContainText('Retirada registrada');
});

test('o leitor mantém a janela aberta quando a reserva não está mais disponível', async ({
  page,
}) => {
  await page.goto('/');
  await signIn(page, staff.email, staff.password);
  await page.route('**/api/service/lookup?*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fulfill({ status: 404, json: { error: 'Reserva cancelada.' } });
  });
  await page.getByRole('button', { name: 'Escanear QR code' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Buscando…')).toBeVisible();
  await expect(dialog.getByRole('alert')).toContainText('Reserva cancelada.');
  await dialog.getByRole('button', { name: 'Ler outro código' }).click();
  await expect(dialog.locator('video')).toBeVisible();
});

test('atendimento atualiza a fila ao voltar o foco depois de uma reserva em outra sessão', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await signIn(page, staff.email, staff.password);
  await page.getByRole('button', { name: 'Retiradas' }).click();
  await expect(page.getByText('Última atualização às')).toBeVisible();
  await expect(page.locator('.queue-item')).toHaveCount(1); // reserva seed de Luiza

  const studentContext = await context.browser()!.newContext();
  try {
    const studentPage = await studentContext.newPage();
    await studentPage.goto('/');
    await firstAccess(studentPage);
    await studentPage.getByRole('button', { name: 'Ver Dom Casmurro', exact: true }).click();
    await studentPage.getByRole('button', { name: 'Reservar livro', exact: true }).click();
    await expect(studentPage.getByRole('heading', { name: 'Reserva feita!' })).toBeVisible();

    // Browser contexts run independently in Playwright; bringToFront alone does
    // not blur the staff page. Dispatch the browser focus event the hook listens to.
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page.locator('.queue-item')).toHaveCount(2);
    await expect(page.locator('.queue-item').filter({ hasText: 'Marina Oliveira' })).toBeVisible();
  } finally {
    await studentContext.close();
  }
});

test('a monitoria publica no mural e a aluna lê o aviso', async ({ page }) => {
  await page.goto('/');
  await signIn(page, 'monitoria@estantegil.test', staff.password);
  await page.getByRole('button', { name: 'Avisos' }).first().click();
  await page.getByRole('button', { name: 'Aviso', exact: true }).click();
  await page.getByLabel('Título').fill('Biblioteca fechada na sexta');
  await page.getByLabel('Texto').fill('Voltamos na segunda, às 7h.');
  await page.getByRole('button', { name: 'Publicar aviso' }).click();
  await expect(page.getByRole('status').first()).toContainText('Aviso publicado');
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await firstAccess(page);
  await page.getByRole('button', { name: 'Avisos' }).first().click();
  await expect(page.getByRole('heading', { name: 'Biblioteca fechada na sexta' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Publicar aviso' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Remover o aviso/ })).toHaveCount(0);
});

test('a bibliotecária cadastra um livro e tira um exemplar de circulação', async ({ page }) => {
  await page.goto('/');
  await signIn(page, staff.email, staff.password);
  await page.getByRole('button', { name: 'Acervo' }).first().click();
  await page.getByRole('button', { name: 'Cadastrar livro' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Título').fill('A Hora da Estrela');
  await form.getByLabel('Autoria').fill('Clarice Lispector');
  await form.getByLabel('Descrição').fill('Macabéa chega ao Rio de Janeiro.');
  await form.getByLabel('Ano').fill('1977');
  await form.getByLabel('Páginas').fill('88');
  await form.getByLabel('Exemplares').fill('1');
  await form.getByRole('button', { name: 'Cadastrar livro' }).click();
  await expect(page.getByRole('status').first()).toContainText('entrou no acervo');
  await page.getByRole('button', { name: 'Ver A Hora da Estrela', exact: true }).click();
  const detail = page.getByRole('dialog');
  await expect(
    detail.getByRole('img', { name: 'Capa de A Hora da Estrela' }).first(),
  ).toBeVisible();
  await detail.getByRole('button', { name: 'Marcar como danificado' }).click();
  await expect(detail.getByRole('button', { name: 'Voltar a circular' })).toBeVisible();
  await expect(detail).toContainText('Danificado');
  await detail.getByRole('button', { name: 'Fechar' }).click();
  await expect(
    page.getByRole('button', { name: 'Ver A Hora da Estrela', exact: true }),
  ).toContainText('Indisponível');
});

test('a monitoria atende, mas não vê a gestão do acervo', async ({ page }) => {
  await page.goto('/');
  await signIn(page, 'monitoria@estantegil.test', staff.password);
  await expect(page.getByLabel('Código da reserva ou empréstimo')).toBeVisible();
  await page.getByRole('button', { name: 'Acervo' }).first().click();
  await expect(page.getByRole('button', { name: 'Cadastrar livro' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Exemplares' })).toHaveCount(0);
});

test('pedir o link por e-mail responde igual para qualquer endereço', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Esqueci minha senha' }).click();
  await page.getByLabel('E-mail').fill('ninguem@exemplo.com');
  await page.getByRole('button', { name: 'Enviar link' }).click();
  await expect(page.getByRole('status')).toContainText('Se houver uma conta com esse e-mail');
});

test('um link de recuperação inválido explica o problema e some da barra', async ({ page }) => {
  await page.goto('/?redefinir=token-que-nao-existe');
  await expect(page.getByRole('heading', { name: 'Escolha sua nova senha' })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.getByLabel('Nova senha', { exact: true }).fill('nova-senha-33');
  await page.getByLabel('Repita a senha').fill('nova-senha-33');
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(page.getByRole('alert')).toContainText('Este link é inválido ou expirou');
});

async function openPeople(page: Page) {
  await page.getByRole('button', { name: 'Pessoas' }).first().click();
  await expect(page.getByRole('heading', { name: 'Pessoas', level: 1 })).toBeVisible();
}

test('a bibliotecária importa a lista e o aluno novo faz o primeiro acesso', async ({ page }) => {
  await page.goto('/');
  await signIn(page, staff.email, staff.password);
  await openPeople(page);
  await page
    .getByRole('textbox', { name: 'Ou cole as células da planilha com o cabeçalho' })
    .fill('matricula;nome;nascimento;turma\n20260101;Ana Souza;05/04/2010;1º ano A\n2026;Erro;x;y');
  await page.getByRole('button', { name: 'Conferir arquivo' }).click();
  await expect(page.getByText('Linha 3:')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Importar/ })).toBeDisabled();
  await page
    .getByRole('textbox', { name: 'Ou cole as células da planilha com o cabeçalho' })
    .fill('matricula;nome;nascimento;turma\n20260101;Ana Souza;05/04/2010;1º ano A');
  await page.getByRole('button', { name: 'Conferir arquivo' }).click();
  await page.getByRole('button', { name: 'Importar 1 aluno' }).click();
  await expect(page.getByRole('status').first()).toContainText('Lista importada');
  await page.getByLabel('Buscar aluno por nome ou matrícula').fill('Ana');
  await expect(page.locator('.person-rows li', { hasText: 'Ana Souza' })).toContainText(
    'Sem primeiro acesso',
  );
  await page.getByRole('button', { name: 'Sair da conta' }).click();

  await page.getByRole('button', { name: 'Primeiro acesso' }).click();
  await page.getByLabel('Matrícula').fill('20260101');
  await page.getByLabel('Data de nascimento').fill('2010-04-05');
  await page.getByRole('button', { name: 'Confirmar dados' }).click();
  await expect(page.getByRole('heading', { name: 'Olá, Ana!' })).toBeVisible();
});

test('a bibliotecária convida a monitoria e desativa uma aluna', async ({ page }) => {
  await page.goto('/');
  await firstAccess(page);
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await signIn(page, staff.email, staff.password);
  await openPeople(page);
  await page.getByLabel('Buscar aluno por nome ou matrícula').fill('Marina');
  await page.getByRole('button', { name: 'Desativar' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Desativar' }).click();
  await expect(page.getByText('Desativado', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Equipe', exact: true }).click();
  await page.getByLabel('Nome').fill('Pedro Alves');
  await page.getByLabel('E-mail').fill('pedro@escola.com');
  await page.getByRole('button', { name: 'Criar acesso e convite' }).click();
  const link = await page.locator('.invite-box code').innerText();
  expect(link).toContain('?redefinir=');
  await expect(page.getByText('Convite pendente')).toBeVisible();
  await page.getByRole('button', { name: 'Sair da conta' }).click();

  await signIn(page, 'marina@exemplo.com', 'senha-segura-1');
  await expect(page.getByRole('alert')).toContainText('Esta conta está desativada');

  await page.goto(new URL(link).pathname + new URL(link).search);
  await page.getByLabel('Nova senha', { exact: true }).fill('senha-do-pedro');
  await page.getByLabel('Repita a senha').fill('senha-do-pedro');
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await signIn(page, 'pedro@escola.com', 'senha-do-pedro');
  await expect(page.getByLabel('Código da reserva ou empréstimo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pessoas' })).toHaveCount(0);
});

// No app Android a interface ocupa a tela inteira e o Capacitor informa a altura das barras do
// sistema em --safe-area-inset-*. Estes testes simulam essas barras e conferem que nenhum texto,
// botão ou imagem fica por baixo delas, em todas as telas.
const bars = { top: 36, bottom: 24 };

async function simulateSystemBars(page: Page) {
  await page.evaluate(({ top, bottom }) => {
    const root = document.documentElement.style;
    root.setProperty('--safe-area-inset-top', `${top}px`);
    root.setProperty('--safe-area-inset-bottom', `${bottom}px`);
  }, bars);
}

async function expectClearOfSystemBars(page: Page, where: string) {
  // Conteúdo que rolou para cima passa por baixo da barra de status, e isso é normal.
  // Aqui vale o que aparece com a página no topo.
  await page.evaluate(() => window.scrollTo(0, 0));
  const problems = await page.evaluate(({ top, bottom }) => {
    const found: string[] = [];
    const visual = new Set(['img', 'svg', 'input', 'textarea', 'video', 'canvas', 'button']);
    for (const el of document.body.querySelectorAll('*')) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity === 0)
        continue;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
      if (!hasText && !visual.has(el.tagName.toLowerCase())) continue;
      const label = `${el.tagName.toLowerCase()}.${(el.getAttribute('class') ?? '').split(' ')[0]} "${(el.textContent ?? '').trim().slice(0, 30)}"`;
      if (rect.bottom > 0 && rect.top < top - 0.5) found.push(`sob a barra de status: ${label}`);
      const nav = el.closest('.mobile-nav');
      if (nav && rect.bottom > innerHeight - bottom + 0.5)
        found.push(`sob a barra de gestos: ${label}`);
    }
    return found;
  }, bars);
  expect(problems, `Telas cobertas pelas barras do sistema em: ${where}`).toEqual([]);
}

test('nenhuma tela do aluno fica sob as barras do sistema', async ({ page }) => {
  await page.goto('/');
  await simulateSystemBars(page);
  await expectClearOfSystemBars(page, 'login');
  await page.getByRole('link', { name: 'Baixar o app Android' }).click();
  await simulateSystemBars(page);
  await expectClearOfSystemBars(page, 'baixar o app');
  await page.goto('/');
  await simulateSystemBars(page);
  await page.getByRole('button', { name: 'Primeiro acesso' }).click();
  await expectClearOfSystemBars(page, 'primeiro acesso');
  await page.getByRole('button', { name: 'Voltar para o login' }).click();
  await page.goto('/?redefinir=qualquer');
  await simulateSystemBars(page);
  await expectClearOfSystemBars(page, 'nova senha');

  await page.goto('/');
  await firstAccess(page);
  await simulateSystemBars(page);
  await expectClearOfSystemBars(page, 'catálogo');
  await page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true }).click();
  await expectClearOfSystemBars(page, 'detalhes do livro');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Avisos' }).first().click();
  await expectClearOfSystemBars(page, 'avisos');
  await page.getByRole('button', { name: 'Minha estante' }).first().click();
  await expectClearOfSystemBars(page, 'minha estante');
});

test('nenhuma tela da equipe fica sob as barras do sistema', async ({ page }) => {
  await page.goto('/');
  await signIn(page, staff.email, staff.password);
  await simulateSystemBars(page);
  await expectClearOfSystemBars(page, 'atendimento');
  await page.getByRole('button', { name: 'Escanear QR code' }).click();
  await expectClearOfSystemBars(page, 'leitor de QR');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Acervo' }).first().click();
  await expectClearOfSystemBars(page, 'acervo');
  await page.getByRole('button', { name: 'Cadastrar livro' }).click();
  await expectClearOfSystemBars(page, 'cadastro de livro');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Pessoas' }).first().click();
  await expectClearOfSystemBars(page, 'pessoas, alunos');
  await page.getByRole('button', { name: 'Equipe', exact: true }).click();
  await expectClearOfSystemBars(page, 'pessoas, equipe');
  await page.getByRole('button', { name: 'Avisos' }).first().click();
  await expectClearOfSystemBars(page, 'avisos');
});

test('a página de download do app abre sem entrar e entrega o APK', async ({ page, request }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Baixar o app Android' }).click();
  await expect(page).toHaveURL(/\/baixar$/);
  await expect(page.getByRole('heading', { name: 'Baixe o aplicativo' })).toBeVisible();
  const link = page.getByRole('link', { name: /Baixar o app \(/ });
  await expect(link).toHaveAttribute('href', '/app/EstanteGil.apk');
  const apk = await request.get('/app/EstanteGil.apk');
  expect(apk.status()).toBe(200);
  expect((await apk.body()).length).toBeGreaterThan(1_000_000);
  await page.getByRole('link', { name: 'Voltar para o login' }).click();
  await expect(page.getByRole('heading', { name: 'Entrar no EstanteGil' })).toBeVisible();
});

test('as três áreas cabem em 320 px e passam no axe-core', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });

  async function audit(where: string) {
    const width = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(
      width.content,
      `Rolagem horizontal em ${where}: ${JSON.stringify(width)}`,
    ).toBeLessThanOrEqual(width.viewport);

    const undersized = await page.locator('body *').evaluateAll((elements) =>
      elements
        .filter((element) =>
          /^(P|H1|H2|H3|LABEL|BUTTON|A|LI|SMALL|STRONG|SPAN)$/.test(element.tagName),
        )
        .filter((element) => element.textContent?.trim())
        .filter((element) => {
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return (
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            rect.width > 0 &&
            rect.height > 0 &&
            Number.parseFloat(style.fontSize) < 12
          );
        })
        .map(
          (element) => `${element.tagName}.${element.className}: ${element.textContent?.trim()}`,
        ),
    );
    expect(undersized, `Texto menor que 12 px em ${where}`).toEqual([]);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      results.violations.flatMap((violation) =>
        violation.nodes.map(
          (node) => `${violation.id}: ${node.target.join(', ')} — ${node.failureSummary}`,
        ),
      ),
      `Violação axe-core em ${where}`,
    ).toEqual([]);
  }

  await page.goto('/');
  await firstAccess(page);
  await audit('aluno: catálogo');
  await page.getByRole('button', { name: 'Minha estante' }).first().click();
  await audit('aluno: minha estante');

  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await signIn(page, 'monitoria@estantegil.test', staff.password);
  await audit('monitoria: atendimento');

  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await signIn(page, staff.email, staff.password);
  await page.getByRole('button', { name: 'Pessoas' }).first().click();
  await audit('bibliotecária: pessoas');
});

test('a equipe distingue alunos homônimos sem receber data de nascimento', async ({ page }) => {
  await page.goto('/');
  await signIn(page, staff.email, staff.password);
  await openPeople(page);
  await page
    .getByRole('textbox', { name: 'Ou cole as células da planilha com o cabeçalho' })
    .fill(
      'matricula;nome;nascimento;turma\n31000001;João Silva;01/01/2010;1º ano A\n31000002;João Silva;02/02/2010;2º ano B',
    );
  await page.getByRole('button', { name: 'Conferir arquivo' }).click();
  await page.getByRole('button', { name: 'Importar 2 alunos' }).click();
  await expect(page.getByRole('status').first()).toContainText('Lista importada');

  const students = [
    { registration: '31000001', birth: '2010-01-01', email: 'joao.a@exemplo.test' },
    { registration: '31000002', birth: '2010-02-02', email: 'joao.b@exemplo.test' },
  ];
  const codes: string[] = [];
  for (const person of students) {
    await page.getByRole('button', { name: 'Sair da conta' }).click();
    await page.getByRole('button', { name: 'Primeiro acesso' }).click();
    await page.getByLabel('Matrícula').fill(person.registration);
    await page.getByLabel('Data de nascimento').fill(person.birth);
    await page.getByRole('button', { name: 'Confirmar dados' }).click();
    await page.getByLabel('E-mail').fill(person.email);
    await page.getByLabel('Senha', { exact: true }).fill('senha-segura-1');
    await page.getByLabel('Repita a senha').fill('senha-segura-1');
    await page.getByRole('button', { name: 'Criar acesso' }).click();
    await page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true }).click();
    await page.getByRole('button', { name: 'Reservar livro', exact: true }).click();
    codes.push(await page.locator('.reservation-code').innerText());
    await page.getByRole('button', { name: 'Entendi, até a biblioteca' }).click();
  }

  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await signIn(page, staff.email, staff.password);
  const queue = page.locator('.queue-item');
  // A fila também contém a reserva fictícia EG-LUIZA1 criada no seed do teste.
  await expect(queue).toHaveCount(3);
  await expect(queue.filter({ hasText: '31000001' })).toHaveCount(1);
  await expect(queue.filter({ hasText: '31000002' })).toHaveCount(1);
  await expect(queue.filter({ hasText: '31000001' })).toContainText('1º ano A');
  await expect(queue.filter({ hasText: '31000002' })).toContainText('2º ano B');

  for (let index = 0; index < students.length; index++) {
    await page.getByLabel('Código da reserva ou empréstimo').fill(codes[index]);
    await page.getByRole('button', { name: 'Buscar código' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('João Silva');
    await expect(dialog).toContainText(students[index].registration);
    await expect(dialog).toContainText(index === 0 ? '1º ano A' : '2º ano B');
    await expect(dialog).not.toContainText(students[index].birth);
    await page.getByRole('button', { name: 'Voltar' }).click();
  }
  }
});

test('Minha estante usa plurais e respeita o limite configurado', async ({ page }) => {
  await page.goto('/');
  await firstAccess(page);
  await page.getByRole('button', { name: 'Minha estante' }).first().click();
  await expect(page.locator('.shelf-summary')).toContainText('1 emprestado');
  await expect(page.locator('.shelf-summary')).toContainText('0 reservados');
  await expect(page.locator('.shelf-summary')).toContainText('Até 2 livros por vez');

  await page.getByRole('button', { name: 'Explorar' }).first().click();
  await page.getByRole('button', { name: 'Ver Dom Casmurro', exact: true }).click();
  await page.getByRole('button', { name: 'Reservar livro', exact: true }).click();
  await page.getByRole('button', { name: 'Entendi, até a biblioteca' }).click();
  await page.getByRole('button', { name: 'Minha estante' }).first().click();
  await expect(page.locator('.shelf-summary')).toContainText('1 emprestado');
  await expect(page.locator('.shelf-summary')).toContainText('1 reservado');

  await page.getByRole('button', { name: 'Explorar' }).first().click();
  await page.getByRole('button', { name: 'Ver O Cortiço', exact: true }).click();
  await page.getByRole('button', { name: 'Reservar livro', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('limite de 2 livros');
});
