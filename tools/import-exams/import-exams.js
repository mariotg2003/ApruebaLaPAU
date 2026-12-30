import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { pageText, splitExercises } from '../../src/exams/pdf-text.js';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const digest = value => createHash('sha256').update(value).digest('hex');
const filenamePattern = /^(\d{4})-(ordinaria|extraordinaria)-enunciado\.pdf$/i;

async function exists(path) {
  try { await readFile(path); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

async function processPdf(examsDir, path, subject, year, session, seenPdfs, seenStatements, validatedIds) {
  const bytes = await readFile(path);
  const hash = digest(bytes);
  const prefix = `${subject === 'matematicas' ? 'mates' : 'fisica'}-${year}-${session}`;
  const draftPath = join(examsDir, 'borradores', `${prefix}.json`);
  if (await exists(draftPath)) {
    const previous = JSON.parse(await readFile(draftPath, 'utf8'));
    return previous.pdfHash === hash
      ? `${prefix}: borrador existente conservado.`
      : `${prefix}: el PDF ha cambiado; borrador existente conservado. Revísalo manualmente.`;
  }
  if (seenPdfs.has(hash)) return `${prefix}: PDF duplicado de ${seenPdfs.get(hash)}; no se ha importado.`;

  const wasmDir = resolve(dirname(fileURLToPath(import.meta.resolve('pdfjs-dist/legacy/build/pdf.mjs'))), '../../wasm');
  const loadingTask = getDocument({ data: new Uint8Array(bytes), useSystemFonts: true, wasmUrl: `${wasmDir}/` });
  const pdf = await loadingTask.promise;
  const pages = [];
  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const text = pageText((await page.getTextContent()).items);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const image = `${prefix}-${hash.slice(0, 12)}-pagina-${pageNumber}.png`;
      const imagePath = join(examsDir, 'recortes', image);
      if (!await exists(imagePath)) await writeFile(imagePath, canvas.toBuffer('image/png'), { flag: 'wx' });
      pages.push({ text, image });
      page.cleanup();
    }
  } finally { await loadingTask.destroy(); }

  const detected = splitExercises(pages).map(exercise => ({
    ...exercise, id: `${prefix}-e${exercise.exerciseNumber}`, part: null, level: 'Examen real',
    statementHash: digest(exercise.statement), statementImage: `exam-crops/${pages[exercise.pageNumber - 1].image}`,
    needsReview: true, reviewNotes: ['Comprobar el enunciado, las fórmulas y los apartados contra el PDF y la imagen de la página.', 'Clasificar y completar la solución antes de validar.'],
    subject, year, session, source: '',
  }));
  const exercises = detected.filter(exercise => !validatedIds.has(exercise.id));
  const duplicates = [];
  for (const exercise of exercises) {
    if (seenStatements.has(exercise.statementHash)) {
      exercise.reviewNotes.push(`Posible duplicado de ${seenStatements.get(exercise.statementHash)}.`);
      duplicates.push(exercise.id);
    } else {
      seenStatements.set(exercise.statementHash, exercise.id);
    }
  }
  const needsOcr = pages.some(page => page.text.replace(/\s/g, '').length < 50);
  await writeFile(draftPath, JSON.stringify({ pdfHash: hash, subject, year, session, needsOcr, exercises }, null, 2) + '\n', { flag: 'wx' });
  seenPdfs.set(hash, prefix);
  return `${prefix}: ${exercises.length} ejercicios, ${exercises.reduce((count, item) => count + item.parts.length, 0)} apartados. ${needsOcr ? 'Posible escaneo: necesita OCR y revisión.' : 'Revisión manual obligatoria.'}${detected.length !== exercises.length ? ` ${detected.length - exercises.length} ya estaban validados y se omitieron.` : ''}${duplicates.length ? ` Posibles duplicados: ${duplicates.join(', ')}.` : ''}`;
}

export async function importExams(root = projectRoot) {
  const examsDir = join(root, 'examenes-reales');
  for (const dir of ['matematicas', 'fisica', 'borradores', 'recortes', 'validados']) await mkdir(join(examsDir, dir), { recursive: true });
  const report = ['# Informe de importación', ''];
  let count = 0;
  let errors = 0;
  const seenPdfs = new Map();
  const seenStatements = new Map();
  const validatedIds = new Set();
  for (const name of (await readdir(join(examsDir, 'validados'))).filter(item => item.endsWith('.json') && item !== 'formatos.json')) {
    const items = JSON.parse(await readFile(join(examsDir, 'validados', name), 'utf8'));
    if (!Array.isArray(items)) throw new Error(`${name}: se esperaba un array de ejercicios.`);
    for (const item of items) {
      if (item.needsReview !== false) continue;
      validatedIds.add(item.id);
      if (typeof item.statement === 'string') seenStatements.set(digest(item.statement), item.id);
    }
  }
  for (const name of (await readdir(join(examsDir, 'borradores'))).filter(item => item.endsWith('.json'))) {
    const draft = JSON.parse(await readFile(join(examsDir, 'borradores', name), 'utf8'));
    if (draft.pdfHash) seenPdfs.set(draft.pdfHash, name);
    for (const item of draft.exercises || []) if (item.statementHash) seenStatements.set(item.statementHash, item.id);
  }
  for (const subject of ['matematicas', 'fisica']) {
    for (const name of (await readdir(join(examsDir, subject))).sort()) {
      if (!name.toLowerCase().endsWith('.pdf')) continue;
      count++;
      const match = name.match(filenamePattern);
      if (!match) {
        report.push(`- ${subject}/${name}: nombre no válido; usa AAAA-ordinaria-enunciado.pdf o AAAA-extraordinaria-enunciado.pdf.`);
        errors++;
        continue;
      }
      try { report.push(`- ${await processPdf(examsDir, join(examsDir, subject, name), subject, Number(match[1]), match[2].toLowerCase(), seenPdfs, seenStatements, validatedIds)}`); }
      catch (error) { report.push(`- ${subject}/${name}: error: ${error.message}`); errors++; }
    }
  }
  if (!count) report.push('No hay PDF para importar.');
  await writeFile(join(examsDir, 'borradores', 'informe-importacion.md'), report.join('\n') + '\n');
  return { report: report.join('\n'), errors };
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const result = await importExams();
  console.log(result.report);
  if (result.errors) process.exitCode = 1;
}
