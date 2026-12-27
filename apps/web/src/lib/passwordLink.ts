/** Link de senha: `/?redefinir=<código>` para trocar a senha e `/?convite=<código>` para a equipe. */
export type PasswordLink = { token: string; invite: boolean };

/** Lê o link e tira o código da barra de endereço, para ele não ficar no histórico. */
export function takePasswordLink(): PasswordLink | null {
  const params = new URLSearchParams(window.location.search);
  const invite = params.get('convite');
  const token = invite || params.get('redefinir');
  if (!token) return null;
  window.history.replaceState(null, '', window.location.pathname);
  return { token, invite: !!invite };
}
