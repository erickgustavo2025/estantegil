import { describe, expect, it } from 'vitest';
import { dateLabel, searchText, timeLabel } from './format';

describe('formatação', () => {
  it('mostra datas e horas no fuso de Recife, sem deslocar o dia por UTC', () => {
    expect(dateLabel('2026-10-22T02:30:00Z')).toBe('21 de out.');
    expect(timeLabel('2026-10-22T15:00:00Z')).toBe('12:00');
  });
  it('busca ignora acentos e maiúsculas', () => {
    expect(searchText('Aluísio AZEVEDO')).toBe('aluisio azevedo');
    expect(searchText('Cortiço').includes(searchText('cortico'))).toBe(true);
  });
});
