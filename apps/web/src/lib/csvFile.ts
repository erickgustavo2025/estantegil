/**
 * Lê o CSV escolhido. Planilhas exportadas no Windows costumam vir em Windows-1252, não em
 * UTF-8; sem esse cuidado, "João" chegaria como "JoÃ£o".
 */
export async function readCsvFile(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
