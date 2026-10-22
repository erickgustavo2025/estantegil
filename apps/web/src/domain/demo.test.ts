import { describe, expect, it } from 'vitest';
import {
  availableCopies,
  cancel,
  checkout,
  createDemo,
  findByCode,
  reserve,
  returnBook,
  student,
} from './demo';
import type { Result } from './types';
const now = new Date('2026-10-22T15:00:00Z');
function success(result: Result) {
  if (!result.ok) throw new Error(result.error);
  return result;
}

describe('circulação demonstrativa', () => {
  it('não oferece uma cópia danificada mesmo quando todas as outras estão reservadas', () => {
    const state = createDemo(now);
    expect(availableCopies(state, 'mensagem', now)).toHaveLength(0);
    expect(reserve(state, 'mensagem', now).ok).toBe(false);
  });
  it('bloqueia uma cópia na reserva e libera após cancelamento do próprio aluno', () => {
    const state = createDemo(now);
    const result = success(reserve(state, 'dom-casmurro', now));
    expect(availableCopies(result.state, 'dom-casmurro', now)).toHaveLength(1);
    expect(
      availableCopies(success(cancel(result.state, result.record!.id)).state, 'dom-casmurro', now),
    ).toHaveLength(2);
    expect(state.circulation).toHaveLength(2);
  });
  it('limita reservas e empréstimos somados sem criar registros adicionais', () => {
    const result = success(reserve(createDemo(now), 'dom-casmurro', now));
    expect(reserve(result.state, 'cortico', now).ok).toBe(false);
    expect(result.state.circulation.filter((r) => r.studentId === student.id)).toHaveLength(2);
  });
  it('não permite reservar a mesma obra que o aluno já pegou', () => {
    expect(reserve(createDemo(now), 'pequeno-principe', now).ok).toBe(false);
  });
  it('não permite cancelar uma reserva de outro aluno', () => {
    expect(cancel(createDemo(now), 'hold-luiza').ok).toBe(false);
  });
  it('libera reserva expirada e não permite sua retirada', () => {
    const state = createDemo(now);
    const tomorrow = new Date('2026-10-23T15:00:00Z');
    expect(availableCopies(state, 'mensagem', tomorrow)).toHaveLength(1);
    expect(checkout(state, 'hold-luiza', tomorrow).ok).toBe(false);
  });
  it('inicia prazo na retirada e rejeita uma segunda confirmação', () => {
    const result = success(checkout(createDemo(now), 'hold-luiza', now));
    expect(result.record?.dueAt).toBe('2026-10-29T15:00:00.000Z');
    expect(checkout(result.state, 'hold-luiza', now).ok).toBe(false);
    expect(availableCopies(result.state, 'mensagem', now)).toHaveLength(0);
  });
  it('uma devolução danificada não torna o exemplar disponível', () => {
    const checkedOut = success(checkout(createDemo(now), 'hold-luiza', now));
    const returned = success(returnBook(checkedOut.state, 'hold-luiza', true));
    expect(availableCopies(returned.state, 'mensagem', now)).toHaveLength(0);
    expect(returnBook(returned.state, 'hold-luiza').ok).toBe(false);
  });
  it('devolução normal libera a cópia e invalida o código para novo atendimento', () => {
    const checkedOut = success(checkout(createDemo(now), 'hold-luiza', now));
    const returned = success(returnBook(checkedOut.state, 'hold-luiza'));
    expect(availableCopies(returned.state, 'mensagem', now)).toHaveLength(1);
    expect(findByCode(returned.state, 'EG-LUIZA1')).toBeUndefined();
  });
  it('o caminho manual aceita espaços externos e letras minúsculas', () => {
    expect(findByCode(createDemo(now), ' eg-luiza1 ')?.id).toBe('hold-luiza');
    expect(findByCode(createDemo(now), 'EG-NOTFOUND')).toBeUndefined();
  });
});
