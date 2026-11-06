import { useState } from 'react';
import { useLibraryContext } from '../../state/useLibrary';
import { StaffPanel } from './StaffPanel';
import { StudentsPanel } from './StudentsPanel';

/** Pessoas da escola: alunos vindos da secretaria e contas da equipe. Só a bibliotecária. */
export function PeoplePage() {
  const { headingRef } = useLibraryContext();
  const [tab, setTab] = useState<'students' | 'staff'>('students');
  return (
    <>
      <div className="page-heading">
        <p className="eyebrow">QUEM USA A BIBLIOTECA</p>
        <h1 ref={headingRef} tabIndex={-1}>
          Pessoas
        </h1>
        <p>Traga a lista de alunos da secretaria e cuide dos acessos da equipe.</p>
      </div>
      <div className="queue-tabs people-tabs" role="group" aria-label="Quem gerenciar">
        <button
          aria-pressed={tab === 'students'}
          className={tab === 'students' ? 'selected' : ''}
          onClick={() => setTab('students')}
        >
          Alunos
        </button>
        <button
          aria-pressed={tab === 'staff'}
          className={tab === 'staff' ? 'selected' : ''}
          onClick={() => setTab('staff')}
        >
          Equipe
        </button>
      </div>
      {tab === 'students' ? <StudentsPanel /> : <StaffPanel />}
    </>
  );
}
