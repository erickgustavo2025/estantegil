import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Copy, UserPlus } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import type { Invite, StaffMember } from '../../domain/types';
import { Feedback, Modal, Status } from '../../components/ui';
import { useLibraryContext } from '../../state/useLibrary';

const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Algo deu errado. Tente novamente.';
const roles: Record<StaffMember['role'], string> = {
  MONITOR: 'Monitoria',
  LIBRARIAN: 'Bibliotecária',
};

function InviteBox({ invite, name }: { invite: Invite; name: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="invite-box" role="status">
      <p>
        {invite.emailed
          ? `Enviamos o convite para o e-mail de ${name}. Se preferir, entregue este link:`
          : `O envio de e-mail não está configurado. Entregue este link a ${name}:`}
      </p>
      <code>{invite.inviteLink}</code>
      <p className="people-help">Vale por 72 horas e só funciona uma vez.</p>
      <button
        className="button secondary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(invite.inviteLink);
            setCopied(true);
          } catch {
            setCopied(false);
          }
        }}
      >
        <Copy size={17} aria-hidden="true" />
        {copied ? 'Link copiado' : 'Copiar link'}
      </button>
    </div>
  );
}

export function StaffPanel() {
  const { user } = useLibraryContext();
  const [members, setMembers] = useState<StaffMember[] | null>(null);
  const [listError, setListError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffMember['role']>('MONITOR');
  const [formError, setFormError] = useState('');
  const [sending, setSending] = useState(false);
  const [invite, setInvite] = useState<{ invite: Invite; name: string } | null>(null);
  const [toggling, setToggling] = useState<StaffMember | null>(null);
  const [toggleError, setToggleError] = useState('');

  const load = useCallback(async () => {
    try {
      setMembers(await api.staffMembers());
      setListError('');
    } catch (error) {
      setListError(messageOf(error));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function create(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      const result = await api.createStaff(name, email, role);
      setInvite({ invite: result, name: name.trim() });
      setName('');
      setEmail('');
      setFormError('');
      await load();
    } catch (error) {
      setFormError(messageOf(error));
    } finally {
      setSending(false);
    }
  }
  async function reinvite(member: StaffMember) {
    try {
      setInvite({ invite: await api.reinvite(member.id), name: member.name });
      await load();
    } catch (error) {
      setListError(messageOf(error));
    }
  }
  async function toggle() {
    if (!toggling) return;
    try {
      await api.setActive(toggling.id, !toggling.active);
      setToggling(null);
      await load();
    } catch (error) {
      setToggleError(messageOf(error));
    }
  }

  return (
    <>
      <form className="people-card" onSubmit={create} aria-labelledby="staff-form-title">
        <h2 id="staff-form-title">Adicionar pessoa à equipe</h2>
        <div className="auth-field">
          <label htmlFor="staff-name">Nome</label>
          <input
            id="staff-name"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="auth-field">
          <label htmlFor="staff-email">E-mail</label>
          <input
            id="staff-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="auth-field">
          <span className="field-label-text" id="staff-role">
            Perfil
          </span>
          <div className="filters" role="group" aria-labelledby="staff-role">
            {(Object.keys(roles) as StaffMember['role'][]).map((item) => (
              <button
                type="button"
                key={item}
                aria-pressed={role === item}
                className={role === item ? 'filter selected' : 'filter'}
                onClick={() => setRole(item)}
              >
                {roles[item]}
              </button>
            ))}
          </div>
          <small className="auth-hint">
            Monitoria atende e publica avisos. Bibliotecária também cuida do acervo e das pessoas.
          </small>
        </div>
        {formError && <Feedback message={formError} error />}
        <button className="button primary" type="submit" disabled={sending}>
          <UserPlus size={18} aria-hidden="true" />
          Criar acesso e convite
        </button>
      </form>
      {invite && <InviteBox invite={invite.invite} name={invite.name} />}

      <section className="people-list" aria-labelledby="staff-title">
        <h2 id="staff-title" className="people-list-title">
          Equipe
        </h2>
        {listError && <Feedback message={listError} error />}
        {members && (
          <ul className="person-rows">
            {members.map((member) => (
              <li key={member.id}>
                <span className="person-main">
                  <strong>{member.name}</strong>
                  <small>
                    {member.email} · {roles[member.role]}
                  </small>
                </span>
                <Status
                  tone={
                    !member.active
                      ? 'muted'
                      : member.invitePending || member.inviteExpired
                        ? 'warning'
                        : 'success'
                  }
                >
                  {!member.active
                    ? 'Desativada'
                    : member.invitePending
                      ? 'Convite pendente'
                      : member.inviteExpired
                        ? 'Convite vencido'
                        : 'Ativa'}
                </Status>
                {member.active && member.id !== user?.id && (
                  <button className="text-button" onClick={() => void reinvite(member)}>
                    Novo convite
                  </button>
                )}
                {member.id !== user?.id && (
                  <button
                    className="text-button"
                    onClick={() => {
                      setToggleError('');
                      setToggling(member);
                    }}
                  >
                    {member.active ? 'Desativar' : 'Reativar'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {toggling && (
        <Modal
          title={toggling.active ? 'Desativar acesso?' : 'Reativar acesso?'}
          onClose={() => setToggling(null)}
        >
          <p className="confirmation-copy">
            {toggling.active
              ? `${toggling.name} deixa de entrar no app e as sessões abertas são encerradas.`
              : `${toggling.name} volta a entrar com o mesmo e-mail e senha.`}
          </p>
          {toggleError && <Feedback message={toggleError} error />}
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setToggling(null)}>
              Voltar
            </button>
            <button
              className={`button ${toggling.active ? 'danger' : 'primary'}`}
              onClick={() => void toggle()}
            >
              {toggling.active ? 'Desativar' : 'Reativar'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
