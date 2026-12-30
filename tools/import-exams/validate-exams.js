import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export async function validateExams(root = projectRoot) {
const examsDir = join(root, 'examenes-reales');
const publishedPath = join(root, 'src', 'data', 'real-exams', 'exams.json');
const source = await readFile(join(root, 'src', 'main.js'), 'utf8');
const start = source.indexOf('\nconst TOPICS=');
const end = source.indexOf('\nconst KEY=');
if (start < 0 || end < 0) throw new Error('No se pudo localizar el catálogo de la aplicación.');
const catalog = vm.runInNewContext(`${source.slice(start, end)}\n({ topics: TOPICS, blocks: BLOCKS, exercises: EXERCISES })`, { REAL_EXAMS: [] });
const ids = new Set(catalog.exercises.map(item => item.id));
const validated = [];
const errors = [];
const validDirs = join(examsDir, 'validados');
await mkdir(validDirs, { recursive: true });
const files = (await readdir(validDirs)).filter(name => name.endsWith('.json')).sort();
let formats = [];

const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const stringList = value => Array.isArray(value) && value.length > 0 && value.every(nonempty);
for (const name of files) {
  let items;
  try { items = JSON.parse(await readFile(join(validDirs, name), 'utf8')); }
  catch (error) { errors.push(`${name}: JSON inválido: ${error.message}`); continue; }
  if (!Array.isArray(items)) { errors.push(`${name}: se esperaba un array de ejercicios.`); continue; }
  if (name === 'formatos.json') { formats = items; continue; }
  for (const [index, item] of items.entries()) {
    const label = `${name}[${index}]`;
    const fail = message => errors.push(`${label}: ${message}`);
    if (!item || typeof item !== 'object' || Array.isArray(item)) { fail('ejercicio inválido'); continue; }
    if (!nonempty(item.id) || !/^[a-z0-9-]+$/.test(item.id)) fail('ID inválido');
    else if (ids.has(item.id)) fail(`ID duplicado: ${item.id}`);
    else ids.add(item.id);
    const block = catalog.blocks.find(entry => entry.id === item.block);
    const topic = catalog.topics.find(entry => entry.id === item.topic);
    if (!block || block.subject !== item.subject) fail('asignatura o bloque inexistente');
    if (!topic || topic.block !== item.block) fail('tema inexistente o fuera del bloque');
    if (item.secondaryTopics !== undefined && (!Array.isArray(item.secondaryTopics) || item.secondaryTopics.some(id => !catalog.topics.some(entry => entry.id === id)))) fail('temas secundarios inválidos');
    if (item.needsReview !== false) fail('el ejercicio debe estar revisado');
    for (const field of ['source', 'statement', 'hint', 'finalAnswer']) if (!nonempty(item[field])) fail(`falta ${field}`);
    if (!stringList(item.solutionSteps) || !stringList(item.commonErrors)) fail('faltan pasos de solución o errores típicos');
    if (!Number.isInteger(item.year) || item.year < 1900 || item.year > 2100) fail('año inválido');
    if (!['ordinaria', 'extraordinaria'].includes(item.session)) fail('convocatoria inválida');
    if (!Number.isInteger(item.exerciseNumber) || item.exerciseNumber < 1) fail('número de ejercicio inválido');
    if (item.part !== null && !nonempty(item.part)) fail('apartado inválido');
    if (typeof item.points !== 'number' || !Number.isFinite(item.points) || item.points <= 0) fail('puntuación inválida');
    if (item.level !== 'Examen real') fail('nivel inválido');
    if (typeof item.estimatedMinutes !== 'number' || !Number.isFinite(item.estimatedMinutes) || item.estimatedMinutes <= 0) fail('tiempo estimado inválido');
    if (!['oficial', 'elaborada'].includes(item.solutionSource)) fail('fuente de solución inválida');
    if (!nonempty(item.statementImage) || !/^exam-crops\/[a-zA-Z0-9._-]+\.png$/.test(item.statementImage)) {
      fail('falta una imagen de referencia válida (exam-crops/nombre.png)');
    } else {
      try { await readFile(join(examsDir, 'recortes', item.statementImage.slice('exam-crops/'.length))); }
      catch (error) { if (error.code === 'ENOENT') fail('no existe la imagen de referencia'); else throw error; }
    }
    validated.push(item);
  }
}
const formatKeys = new Set();
for (const [index, format] of formats.entries()) {
  const label = `formatos.json[${index}]`;
  if (!format || typeof format !== 'object' || Array.isArray(format)) { errors.push(`${label}: formato inválido`); continue; }
  const key = `${format.subject}-${format.year}-${format.session}`;
  if (formatKeys.has(key)) errors.push(`${label}: convocatoria duplicada`);
  formatKeys.add(key);
  const examItems = validated.filter(item => item.subject === format.subject && item.year === format.year && item.session === format.session);
  if (!examItems.length) errors.push(`${label}: no hay ejercicios validados para esta convocatoria`);
  if (!Array.isArray(format.groups) || !format.groups.length) { errors.push(`${label}: faltan grupos de elección`); continue; }
  const groupedIds = [];
  for (const group of format.groups) {
    if (!group || !nonempty(group.label) || !Array.isArray(group.exerciseIds) || !Number.isInteger(group.choose) || group.choose < 1 || group.choose > group.exerciseIds.length) {
      errors.push(`${label}: grupo o número de ejercicios inválido`);
      continue;
    }
    for (const id of group.exerciseIds) {
      if (!examItems.some(item => item.id === id)) errors.push(`${label}: ejercicio ajeno o inexistente: ${id}`);
      if (groupedIds.includes(id)) errors.push(`${label}: ejercicio repetido en los grupos: ${id}`);
      groupedIds.push(id);
    }
  }
  if (examItems.some(item => !groupedIds.includes(item.id))) errors.push(`${label}: faltan ejercicios en los grupos`);
}
if (errors.length) {
  return { errors, count: 0 };
} else {
  const imageDir = join(root, 'public', 'exam-crops');
  await mkdir(imageDir, { recursive: true });
  for (const item of validated) {
    const imageName = item.statementImage.slice('exam-crops/'.length);
    await copyFile(join(examsDir, 'recortes', imageName), join(imageDir, imageName));
  }
  await writeFile(join(imageDir, 'manifest.json'), JSON.stringify([...new Set(validated.map(item => item.statementImage))], null, 2) + '\n');
  const old = await readFile(publishedPath, 'utf8');
  const output = JSON.stringify(validated, null, 2) + '\n';
  if (old !== output) {
    const previous = JSON.parse(old);
    if (previous.length) {
      const backup = join(examsDir, 'validados', `copia-publicada-${Date.now()}.bak`);
      await writeFile(backup, old, { flag: 'wx' });
      console.log(`Copia de la publicación anterior: ${backup}`);
    }
    await writeFile(publishedPath, output);
  }
  await writeFile(join(root, 'src', 'data', 'real-exams', 'formats.json'), JSON.stringify(formats, null, 2) + '\n');
  return { errors, count: validated.length };
}
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const result = await validateExams();
  if (result.errors.length) {
    console.error(result.errors.join('\n'));
    process.exitCode = 1;
  } else console.log(`${result.count} ejercicios validados publicados.`);
}
