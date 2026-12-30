import { BaseDirectory, exists, mkdir, readFile, remove, writeFile } from '@tauri-apps/plugin-fs';

const options = { baseDir: BaseDirectory.AppLocalData };
const pathFor = hash => {
  if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error('Identificador de PDF no válido.');
  return `exam-pdfs/${hash}.pdf`;
};

export async function savePdf(hash, bytes) {
  await mkdir('exam-pdfs', { ...options, recursive: true });
  const path = pathFor(hash);
  if (await exists(path, options)) {
    const stored = await readFile(path, options);
    if (stored.length !== bytes.length || stored.some((byte, index) => byte !== bytes[index])) {
      throw new Error('Ya existe un archivo diferente con ese identificador.');
    }
    return;
  }
  await writeFile(path, bytes, { ...options, createNew: true });
}

export function readPdf(hash) {
  return readFile(pathFor(hash), options);
}

export async function removePdf(hash) {
  const path = pathFor(hash);
  if (await exists(path, options)) await remove(path, options);
}
