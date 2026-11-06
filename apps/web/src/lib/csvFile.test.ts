import { describe, expect, it } from 'vitest';
import { readCsvFile } from './csvFile';

const file = (bytes: number[]) => new File([new Uint8Array(bytes)], 'alunos.csv');

describe('leitura do CSV', () => {
  it('lê UTF-8 normalmente', async () => {
    const text = 'João';
    expect(await readCsvFile(new File([text], 'a.csv'))).toBe('João');
  });
  it('cai para Windows-1252 quando o arquivo não é UTF-8', async () => {
    // "João" em Windows-1252: J o 0xE3 o
    expect(await readCsvFile(file([0x4a, 0x6f, 0xe3, 0x6f]))).toBe('João');
  });
});
