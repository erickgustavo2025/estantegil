import { useCallback, useEffect, useState } from 'react';
import { FileUp, Search, UploadCloud } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import { readCsvFile } from '../../lib/csvFile';
import type { ImportResult, StudentRow } from '../../domain/types';
import { EmptyState, Feedback, Modal, Status } from '../../components/ui';

const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Algo deu errado. Tente novamente.';
const example = 'matricula;nome;nascimento;turma\n20260101;Ana Souza;05/04/2010;1º ano A';

export function StudentsPanel() {
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState<ImportResult | null>(null);
  const [importError, setImportError] = useState('');
  const [imported, setImported] = useState('');
  const [working, setWorking] = useState(false);
  const [query, setQuery] = useState('');
  const [list, setList] = useState<{ total: number; items: StudentRow[] } | null>(null);
  const [listError, setListError] = useState('');
  const [toggling, setToggling] = useState<StudentRow | null>(null);
  const [toggleError, setToggleError] = useState('');

  const load = useCallback(async (term: string) => {
    try {
      setList(await api.students(term));
      setListError('');
    } catch (error) {
      setListError(messageOf(error));
    }
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => void load(query), 250);
    return () => clearTimeout(timer);
  }, [query, load]);

  async function check(apply: boolean) {
    setWorking(true);
    setImportError('');
    try {
      const result = await api.importStudents(csv, apply);
      setPreview(result);
      if (result.applied) {
        setImported(
          `Lista importada: ${result.created} novos e ${result.updated} atualizados. Eles já podem fazer o primeiro acesso.`,
        );
        setPreview(null);
        setCsv('');
        setFileName('');
        await load(query);
      } else setImported('');
    } catch (error) {
      setImportError(messageOf(error));
    } finally {
      setWorking(false);
    }
  }
  async function toggle() {
    if (!toggling) return;
    try {
      await api.setActive(toggling.id, !toggling.active);
      setToggling(null);
      await load(query);
    } catch (error) {
      setToggleError(messageOf(error));
    }
  }

  const changes = preview ? preview.created + preview.updated : 0;
  return (
    <>
      <section className="people-card" aria-labelledby="import-title">
        <h2 id="import-title">Importar a lista da secretaria</h2>
        <p className="people-help">
          Use um CSV com as colunas <strong>matrícula</strong>, <strong>nome</strong>,{' '}
          <strong>nascimento</strong> e, se quiser, <strong>turma</strong>. Alunos que já existem
          são atualizados pela matrícula; quem não está no arquivo continua como está.
        </p>
        <pre className="csv-example" aria-label="Exemplo de arquivo">
          {example}
        </pre>
        <label className="file-pick">
          <FileUp size={18} aria-hidden="true" />
          {fileName || 'Escolher arquivo CSV'}
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setFileName(file.name);
              setCsv(await readCsvFile(file));
              setPreview(null);
              setImported('');
            }}
          />
        </label>
        <div className="auth-field">
          <label htmlFor="csv-text">Ou cole o conteúdo</label>
          <textarea
            id="csv-text"
            rows={4}
            spellCheck={false}
            value={csv}
            onChange={(event) => {
              setCsv(event.target.value);
              setPreview(null);
            }}
          />
        </div>
        {importError && <Feedback message={importError} error />}
        {imported && <Feedback message={imported} />}
        {preview && (
          <div className="import-preview" role="status">
            <p>
              <strong>{preview.created}</strong> novos · <strong>{preview.updated}</strong>{' '}
              atualizados · <strong>{preview.unchanged}</strong> sem mudança
            </p>
            {preview.errors.length > 0 && (
              <>
                <p className="field-error">
                  Corrija {preview.errors.length === 1 ? 'a linha abaixo' : 'as linhas abaixo'} e
                  confira de novo. Nada foi importado.
                </p>
                <ul className="import-errors">
                  {preview.errors.slice(0, 50).map((error) => (
                    <li key={`${error.line}-${error.message}`}>
                      {error.line > 0 && <strong>Linha {error.line}:</strong>} {error.message}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
        <div className="people-actions">
          <button
            className="button secondary"
            disabled={!csv.trim() || working}
            onClick={() => void check(false)}
          >
            Conferir arquivo
          </button>
          <button
            className="button primary"
            disabled={!preview || preview.errors.length > 0 || changes === 0 || working}
            onClick={() => void check(true)}
          >
            <UploadCloud size={18} aria-hidden="true" />
            {preview && changes > 0 ? `Importar ${changes} alunos` : 'Importar'}
          </button>
        </div>
      </section>

      <section className="people-list" aria-labelledby="students-title">
        <div className="section-heading">
          <div>
            <h2 id="students-title">Alunos</h2>
            <p aria-live="polite">
              {list
                ? `${list.total} cadastrados${query ? `, ${list.items.length} encontrados` : ''}`
                : ''}
            </p>
          </div>
        </div>
        <label className="search-box" htmlFor="student-search">
          <Search size={20} aria-hidden="true" />
          <input
            id="student-search"
            type="search"
            placeholder="Nome ou matrícula"
            aria-label="Buscar aluno por nome ou matrícula"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {listError && <Feedback message={listError} error />}
        {list && !list.items.length && (
          <EmptyState
            title={query ? 'Nenhum aluno encontrado' : 'Nenhum aluno cadastrado'}
            description={
              query ? 'Confira o nome ou a matrícula.' : 'Importe a lista da secretaria.'
            }
          />
        )}
        {list && list.items.length > 0 && (
          <ul className="person-rows">
            {list.items.map((student) => (
              <li key={student.id}>
                <span className="person-main">
                  <strong>{student.name}</strong>
                  <small>
                    {student.registration} · {student.detail}
                  </small>
                </span>
                <Status
                  tone={!student.active ? 'muted' : student.hasAccount ? 'success' : 'warning'}
                >
                  {!student.active
                    ? 'Desativado'
                    : student.hasAccount
                      ? 'Conta criada'
                      : 'Sem primeiro acesso'}
                </Status>
                <button
                  className="text-button"
                  onClick={() => {
                    setToggleError('');
                    setToggling(student);
                  }}
                >
                  {student.active ? 'Desativar' : 'Reativar'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {toggling && (
        <Modal
          title={toggling.active ? 'Desativar aluno?' : 'Reativar aluno?'}
          onClose={() => setToggling(null)}
        >
          <p className="confirmation-copy">
            {toggling.active
              ? `${toggling.name} deixa de entrar no app e as sessões abertas são encerradas. O histórico continua guardado.`
              : `${toggling.name} volta a entrar no app com a mesma conta.`}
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
