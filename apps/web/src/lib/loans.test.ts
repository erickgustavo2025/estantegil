import { expect, it } from 'vitest';
import { dueLabel, dueStatus, firstLoan } from './loans';
import type { Circulation } from '../domain/types';

it('usa o dia da escola mesmo após a virada do dia em UTC', () => {
  const today = new Date('2026-12-29T01:00:00Z');
  expect(dueStatus('2026-12-27T12:00:00Z', today)).toBe('Atrasado');
  expect(dueStatus('2026-12-28T12:00:00Z', today)).toBe('Vence hoje');
  expect(dueStatus('2026-12-29T12:00:00Z', today)).toBe('');
});

it('mostra texto claro para atrasado, vence hoje e em dia', () => {
  const today = new Date('2026-12-29T12:00:00Z');
  expect(dueLabel('2026-12-27T12:00:00Z', today)).toMatch(/^Atrasado · Devolver até/);
  expect(dueLabel('2026-12-29T12:00:00Z', today)).toMatch(/^Vence hoje · Devolver até/);
  expect(dueLabel('2026-12-30T12:00:00Z', today)).toMatch(/^Devolver até/);
});

it('prioriza o prazo mais próximo entre empréstimos ativos', () => {
  const record: Circulation = {
    id: '1',
    code: 'A',
    bookId: '1',
    state: 'BORROWED',
    createdAt: '2026-12-01',
    expiresAt: '2026-12-03',
    dueAt: '2026-12-30',
  };
  const first = { ...record, id: '2', dueAt: '2026-12-28' };
  expect(firstLoan([record, first, { ...record, state: 'RETURNED', dueAt: '2026-12-25' }])).toBe(
    first,
  );
});
