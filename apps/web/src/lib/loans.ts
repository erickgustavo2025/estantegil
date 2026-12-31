import type { Circulation } from '../domain/types';
import { dateLabel } from './format';

const schoolDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Recife' });

export function dueStatus(dueAt: string, today = new Date()) {
  const due = schoolDate.format(new Date(dueAt));
  const current = schoolDate.format(today);
  if (due < current) return 'Atrasado';
  if (due === current) return 'Vence hoje';
  return '';
}

export function dueLabel(dueAt: string, today = new Date()) {
  return [dueStatus(dueAt, today), 'Devolver até ' + dateLabel(dueAt)].filter(Boolean).join(' · ');
}

export function firstLoan(records: Circulation[]) {
  return records
    .filter((record) => record.state === 'BORROWED' && record.dueAt)
    .sort((a, b) => Date.parse(a.dueAt!) - Date.parse(b.dueAt!))[0];
}
