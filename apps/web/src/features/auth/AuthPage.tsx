import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Mail,
  UserRoundCheck,
} from 'lucide-react';
import type { Person } from '../../domain/types';
import { Feedback } from '../../components/ui';
import { ServerNotice } from '../../components/ServerNotice';
import { wake } from '../../lib/api';
import { apiBase, canChooseServer, chooseServer } from '../../lib/server';
import type { PasswordLink } from '../../lib/passwordLink';
import type { AuthModel } from '../../state/useAuth';

type View =
  'login' | 'first-access' | 'register' | 'recover' | 'recover-identity' | 'reset-token' | 'invite';

const titles: Record<View, { eyebrow: string; title: string; intro: string }> = {
  login: {
    eyebrow: 'BEM-VINDO DE VOLTA',
    title: 'Entrar no EstanteGil',
    intro: 'Use o e-mail e a senha que você cadastrou.',
  },
  'first-access': {
    eyebrow: 'PRIMEIRO ACESSO',
    title: 'Vamos confirmar quem é você',
    intro: 'Informe a matrícula e a data de nascimento para começar.',
  },
  register: {
    eyebrow: 'QUASE LÁ',
    title: 'Crie seu acesso',
    intro: 'Escolha um e-mail e uma senha para os próximos acessos.',
  },
  recover: {
    eyebrow: 'RECUPERAR SENHA',
    title: 'Vamos criar uma nova senha',
    intro: 'Informe o e-mail da sua conta. Enviaremos um link que vale por 30 minutos.',
  },
  'recover-identity': {
    eyebrow: 'RECUPERAR SENHA',
    title: 'Confirme quem é você',
    intro:
      'Sem acesso ao e-mail? Confirme a matrícula e a data de nascimento e escolha a nova senha.',
  },
  'reset-token': {
    eyebrow: 'NOVA SENHA',
    title: 'Escolha sua nova senha',
    intro: 'Depois de salvar, entre com a nova senha. As sessões abertas serão encerradas.',
  },
  invite: {
    eyebrow: 'BOAS-VINDAS À EQUIPE',
    title: 'Crie sua senha',
    intro: 'Seu acesso à biblioteca está pronto. Escolha uma senha e entre com o seu e-mail.',
  },
};

function Field({
  id,
  label,
  error,
  hint,
  ...input
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ');
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...input}
      />
      {hint && !error && (
        <small id={`${id}-hint`} className="auth-hint">
          {hint}
        </small>
      )}
      {error && (
        <small id={`${id}-error`} className="field-error">
          {error}
        </small>
      )}
    </div>
  );
}

function PasswordField({
  id,
  label,
  autoComplete,
  value,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  autoComplete: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="password-box">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          required
        />
        <button
          type="button"
          className="icon-button"
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
      {hint && (
        <small id={`${id}-hint`} className="auth-hint">
          {hint}
        </small>
      )}
    </div>
  );
}

export function AuthPage({
  auth,
  link,
  onLeaveLink,
  onEnter,
}: {
  auth: AuthModel;
  link: PasswordLink | null;
  onLeaveLink: () => void;
  onEnter: (person: Person) => void;
}) {
  const [view, setView] = useState<View>(link ? (link.invite ? 'invite' : 'reset-token') : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [registration, setRegistration] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [firstName, setFirstName] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(
    auth.ended ? 'Sua sessão terminou. Entre de novo para continuar.' : '',
  );
  const [server, setServer] = useState(apiBase);
  const [serverError, setServerError] = useState('');
  const [serverSaved, setServerSaved] = useState(apiBase() !== '');
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [view]);

  function go(next: View, message = '') {
    setView(next);
    setError('');
    setNotice(message);
    setPassword('');
    setConfirm('');
  }
  function fail(message: string) {
    setError(message);
    setNotice('');
  }
  function passwordsMatch() {
    if (password === confirm) return true;
    fail('As senhas não são iguais. Digite a mesma senha nos dois campos.');
    return false;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      if (view === 'login') {
        const result = await auth.signIn(email, password);
        if (result.ok) onEnter(result.person);
        else fail(result.error);
      } else if (view === 'first-access') {
        const result = await auth.verifyFirstAccess(registration, birthDate);
        if (result.ok) {
          setFirstName(result.firstName);
          go('register');
        } else fail(result.error);
      } else if (view === 'register') {
        if (!passwordsMatch()) return;
        const result = await auth.signUp(registration, birthDate, email, password);
        if (result.ok) onEnter(result.person);
        else fail(result.error);
      } else if (view === 'recover') {
        const result = await auth.requestReset(email);
        if (result.ok) {
          setError('');
          setNotice(result.message);
        } else fail(result.error);
      } else if (link && (view === 'reset-token' || view === 'invite')) {
        if (!passwordsMatch()) return;
        const result = await auth.resetWithToken(link.token, password);
        if (result.ok) {
          const done = view === 'invite' ? 'Senha criada. Entre' : 'Senha atualizada. Entre';
          go('login', `${done} com ela para continuar.`);
          if (auth.user) void auth.signOut();
          onLeaveLink();
        } else fail(result.error);
      } else {
        if (!passwordsMatch()) return;
        const result = await auth.recover(registration, birthDate, password);
        if (result.ok) go('login', 'Senha atualizada. Entre com a nova senha.');
        else fail(result.error);
      }
    } finally {
      setSending(false);
    }
  }

  const copy = titles[view];
  const identity = view === 'first-access' || view === 'recover-identity';
  const fromLink = view === 'reset-token' || view === 'invite';
  const choosing = view === 'register' || view === 'recover-identity' || fromLink;
  return (
    <main id="main" className="auth-layout">
      <section className="auth-hero" aria-hidden="true">
        <div className="auth-hero-copy">
          <p>A biblioteca da escola, da descoberta à devolução.</p>
          <span>ETE Adv. José David Gil Rodrigues</span>
        </div>
      </section>
      <section className="auth-panel" aria-labelledby="auth-title">
        <div className="auth-card">
          <div className="auth-brand">
            <img src="/brand/estantegil.png" alt="" />
            <strong>
              Estante<span>Gil</span>
            </strong>
          </div>
          <p className="eyebrow">{copy.eyebrow}</p>
          <h1 id="auth-title" ref={headingRef} tabIndex={-1}>
            {view === 'register' && firstName ? `Olá, ${firstName}!` : copy.title}
          </h1>
          <p className="intro">{copy.intro}</p>
          <ServerNotice onRetry={() => void wake()} />
          {fromLink && auth.user && (
            <p className="subtle-note">
              A conta de {auth.user.name} está aberta aqui. Ao salvar a senha, ela sai deste
              aparelho.
            </p>
          )}
          {notice && <Feedback message={notice} />}
          {error && <Feedback message={error} error />}
          {canChooseServer() && (
            <form
              className="server-choice"
              onSubmit={(event) => {
                event.preventDefault();
                const problem = chooseServer(server);
                setServerError(problem ?? '');
                setServerSaved(!problem);
                if (!problem) setServer(apiBase());
              }}
            >
              <Field
                id="server"
                label="Servidor da biblioteca"
                type="url"
                inputMode="url"
                autoComplete="off"
                value={server}
                onChange={(event) => {
                  setServer(event.target.value);
                  setServerSaved(false);
                }}
                error={serverError}
                hint={serverSaved ? 'Endereço salvo neste aparelho.' : 'Peça o endereço à equipe.'}
                required
              />
              <button className="button secondary" type="submit">
                Salvar servidor
              </button>
            </form>
          )}
          <form onSubmit={submit}>
            {identity && (
              <>
                <Field
                  id="registration"
                  label="Matrícula"
                  inputMode="numeric"
                  autoComplete="off"
                  value={registration}
                  onChange={(event) => setRegistration(event.target.value)}
                  required
                />
                <Field
                  id="birth-date"
                  label="Data de nascimento"
                  type="date"
                  autoComplete="bday"
                  value={birthDate}
                  onChange={(event) => setBirthDate(event.target.value)}
                  required
                />
              </>
            )}
            {(view === 'login' || view === 'register' || view === 'recover') && (
              <Field
                id="email"
                label="E-mail"
                type="email"
                autoComplete={view === 'login' ? 'username' : 'email'}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            )}
            {(view === 'login' || choosing) && (
              <PasswordField
                id="password"
                label={['login', 'register', 'invite'].includes(view) ? 'Senha' : 'Nova senha'}
                autoComplete={view === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={setPassword}
                hint={view === 'login' ? undefined : 'Entre 8 e 72 caracteres.'}
              />
            )}
            {choosing && (
              <PasswordField
                id="confirm"
                label="Repita a senha"
                autoComplete="new-password"
                value={confirm}
                onChange={setConfirm}
              />
            )}
            <button className="button primary wide" type="submit" disabled={sending}>
              {view === 'login' && (
                <>
                  <LogIn size={18} aria-hidden="true" />
                  Entrar
                </>
              )}
              {view === 'first-access' && (
                <>
                  <UserRoundCheck size={18} aria-hidden="true" />
                  Confirmar dados
                </>
              )}
              {view === 'register' && (
                <>
                  Criar acesso
                  <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
              {view === 'recover' && (
                <>
                  <Mail size={18} aria-hidden="true" />
                  Enviar link
                </>
              )}
              {(view === 'recover-identity' || fromLink) && (
                <>
                  <KeyRound size={18} aria-hidden="true" />
                  {view === 'invite' ? 'Criar senha' : 'Salvar nova senha'}
                </>
              )}
            </button>
          </form>
          <div className="auth-links">
            {view === 'login' ? (
              <>
                <button className="text-button" onClick={() => go('first-access')}>
                  Primeiro acesso
                </button>
                <button className="text-button" onClick={() => go('recover')}>
                  Esqueci minha senha
                </button>
              </>
            ) : (
              <>
                <button
                  className="text-button"
                  onClick={() => {
                    go('login');
                    onLeaveLink();
                  }}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  {fromLink && auth.user ? 'Voltar para a conta aberta' : 'Voltar para o login'}
                </button>
                {view === 'recover' && (
                  <button className="text-button" onClick={() => go('recover-identity')}>
                    Usar matrícula e nascimento
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
