import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { importExams } from '../tools/import-exams/import-exams.js';
import { validateExams } from '../tools/import-exams/validate-exams.js';
import { LIBRARY_KEY, deleteExamData, mergeDetectedExercises, reviewErrors } from '../src/exams/library.js';
import { libraryView } from '../src/exams/library-view.js';
import { splitExerciseCaptures } from '../src/exams/pdf-text.js';
import utils from './utils.cjs';

async function temporaryProject(t) {
  const root = await mkdtemp(join(tmpdir(), 'pau-exams-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'src', 'data', 'real-exams'), { recursive: true });
  await writeFile(join(root, 'src', 'main.js'), await readFile(resolve('src/main.js')));
  await writeFile(join(root, 'src', 'data', 'real-exams', 'exams.json'), '[]\n');
  return root;
}

function makePdf() {
  const stream = [
    'BT /F1 14 Tf 50 750 Td',
    '(Ejercicio 1. 2 puntos) Tj',
    '0 -20 Td (a\\) Calcula el valor de la funcion propuesta. 1 punto) Tj',
    '0 -20 Td (b\\) Explica el resultado obtenido paso a paso.) Tj',
    '0 -30 Td (Ejercicio 2.) Tj',
    '0 -20 Td (Resuelve el segundo ejercicio de prueba.) Tj',
    'ET',
  ].join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const [index, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf);
}

const realExercise = {
  id: 'mates-2025-ordinaria-e1', subject: 'matematicas', block: 'analisis',
  topic: 'funciones', source: 'PAU Andalucía 2025 ordinaria', year: 2025,
  session: 'ordinaria', exerciseNumber: 1, part: null, points: 2,
  level: 'Examen real', statement: 'Enunciado de prueba', statementImage: 'exam-crops/prueba.png',
  hint: 'Una pista', solutionSteps: ['Paso de prueba'], finalAnswer: 'Respuesta de prueba',
  commonErrors: ['Error de prueba'], estimatedMinutes: 15, solutionSource: 'oficial',
  needsReview: false,
};

test('importa PDF locales con ejercicios, apartados y páginas, y conserva el borrador al repetir', async t => {
  const root = await temporaryProject(t);
  const empty = await importExams(root);
  assert.match(empty.report, /No hay PDF/);
  const examDir = join(root, 'examenes-reales');
  await writeFile(join(examDir, 'matematicas', '2025-ordinaria-enunciado.pdf'), makePdf());
  const result = await importExams(root);
  assert.equal(result.errors, 0, result.report);
  const draftPath = join(examDir, 'borradores', 'mates-2025-ordinaria.json');
  const draft = JSON.parse(await readFile(draftPath, 'utf8'));
  assert.equal(draft.exercises.length, 2);
  assert.deepEqual(draft.exercises[0].parts.map(part => part.part), ['a', 'b']);
  assert.equal(draft.exercises[0].points, 2);
  assert.equal(draft.exercises[0].parts[0].points, 1);
  assert.match(draft.exercises[0].parts[0].statement, /Calcula/);
  assert.equal(draft.exercises[0].needsReview, true);
  assert.ok((await readFile(join(examDir, 'recortes', draft.exercises[0].statementImage.slice('exam-crops/'.length)))).length > 100);
  draft.exercises[0].reviewNotes.push('Anotación conservada');
  await writeFile(draftPath, JSON.stringify(draft));
  assert.match((await importExams(root)).report, /borrador existente conservado/);
  assert.match(await readFile(draftPath, 'utf8'), /Anotación conservada/);
  await writeFile(join(examDir, 'fisica', '2026-ordinaria-enunciado.pdf'), makePdf());
  assert.match((await importExams(root)).report, /PDF duplicado/);
});

test('valida campos, IDs, clasificación y formato antes de publicar', async t => {
  const root = await temporaryProject(t);
  const examDir = join(root, 'examenes-reales');
  await mkdir(join(examDir, 'validados'), { recursive: true });
  await mkdir(join(examDir, 'recortes'), { recursive: true });
  await writeFile(join(examDir, 'recortes', 'prueba.png'), 'imagen de prueba');
  const validatedPath = join(examDir, 'validados', 'ejercicios.json');
  await writeFile(validatedPath, JSON.stringify([realExercise, { ...realExercise, block: 'inexistente' }]));
  const invalid = await validateExams(root);
  assert.match(invalid.errors.join('\n'), /duplicado/);
  assert.match(invalid.errors.join('\n'), /bloque inexistente/);
  assert.equal(await readFile(join(root, 'src', 'data', 'real-exams', 'exams.json'), 'utf8'), '[]\n');
  await writeFile(validatedPath, JSON.stringify([realExercise]));
  await writeFile(join(examDir, 'validados', 'formatos.json'), JSON.stringify([{
    subject: 'matematicas', year: 2025, session: 'ordinaria',
    groups: [{ label: 'Parte 1', choose: 1, exerciseIds: [realExercise.id] }],
  }]));
  const valid = await validateExams(root);
  assert.deepEqual(valid.errors, []);
  assert.equal(valid.count, 1);
  assert.equal(JSON.parse(await readFile(join(root, 'src', 'data', 'real-exams', 'exams.json'), 'utf8'))[0].id, realExercise.id);
});

test('excluye borradores y solo muestra soluciones del examen tras terminarlo', () => {
  const format = { subject: 'matematicas', year: 2025, session: 'ordinaria', groups: [{ label: 'Parte 1', choose: 1, exerciseIds: [realExercise.id] }] };
  const { app } = utils.loadApp(null, null, false, [realExercise, { ...realExercise, id: 'pendiente', needsReview: true }], [format]);
  assert.ok(!app.exercises.some(item => item.id === 'pendiente'));
  app.state.topic = 'funciones';
  app.state.origin = 'Examen real';
  assert.deepEqual(Array.from(app.filtered(), item => item.id), [realExercise.id]);
  app.state.practiceMode = 'examen';
  app.state.examChoice = 'matematicas-2025-ordinaria';
  app.state.examSelected = [];
  assert.equal(app.startExam(), false);
  app.state.examSelected = [realExercise.id];
  assert.equal(app.startExam(), true);
  assert.doesNotMatch(app.views.ejercicios(), /Respuesta de prueba/);
  app.state.examSession.deadline = 0;
  assert.equal(app.finishExpiredExam(), true);
  assert.match(app.views.ejercicios(), /Respuesta de prueba/);
});

test('la biblioteca local solo incorpora ejercicios revisados y completos y conserva el progreso', () => {
  const hash = 'a'.repeat(64);
  const complete = {
    id: `local-${hash}-1`, exerciseNumber: 1, pageNumber: 1, topic: 'funciones',
    points: 2, statement: 'Enunciado', hint: 'Pista', solution: 'Solución',
    finalAnswer: 'Resultado', commonErrors: 'Error frecuente', estimatedMinutes: 10,
    solutionSource: 'oficial', needsReview: false,
  };
  const exam = { hash, fileName: 'prueba.pdf', subject: 'matematicas', source: 'Prueba', year: 2025, session: 'ordinaria', pageCount: 1, exercises: [
    complete,
    { ...complete, id: `local-${hash}-2`, needsReview: true },
    { ...complete, id: `local-${hash}-3`, pageNumber: 2 },
  ] };
  const { app, storage } = utils.loadApp({ results: { [complete.id]: 'ok' } }, null, false, [], [], [exam]);
  app.loadLocalExams();
  assert.deepEqual(Array.from(app.exercises.filter(item => item.localImported), item => item.id), [complete.id]);
  assert.equal(app.state.results[complete.id], 'ok');
  assert.match(reviewErrors(exam, exam.exercises[2], app.topics, app.blocks).join(' '), /página válida/);
  assert.match(reviewErrors(exam, { ...complete, topic: '', solution: '' }, app.topics, app.blocks).join(' '), /tema.*solución/);
  app.getLocalExams()[0].exercises[0].needsReview = true;
  assert.equal(app.saveLocalExams(), true);
  assert.ok(!app.exercises.some(item => item.id === complete.id));
  assert.equal(app.state.results[complete.id], 'ok');
  assert.equal(JSON.parse(storage.get(LIBRARY_KEY))[0].exercises[0].needsReview, true);
});

test('la biblioteca corrupta no se sobrescribe y la vista informa del error', () => {
  const corrupt = '[{"hash":"invalido"}]';
  const { app, storage } = utils.loadApp(null, null, false, [], [], corrupt);
  app.loadLocalExams();
  assert.equal(storage.get(LIBRARY_KEY), corrupt);
  assert.match(app.views.cargarExamenes(), /No se pudo abrir la biblioteca/);
  assert.match(app.views.cargarExamenes(), /disabled/);
});

test('la vista muestra carga accesible y permite transcribir un PDF sin ejercicios', () => {
  const hash = 'b'.repeat(64);
  const exam = { hash, fileName: '<examen>.pdf', source: 'Prueba', year: 2025, session: 'ordinaria', needsOcr: true, exercises: [] };
  const markup = libraryView({ exams: [exam], selectedExam: hash, selectedExercise: '', subjects: [], blocks: [], topics: [], subject: '', status: { busy: true, error: false, message: 'Analizando página 1 de 2' }, storageError: '' });
  assert.match(markup, /exam-spinner/);
  assert.match(markup, /aria-live="polite"/);
  assert.match(markup, /Analizando página 1 de 2/);
  assert.match(markup, /Crear ejercicio manual/);
  assert.match(markup, /No se pudieron analizar todas las páginas/);
  assert.match(markup, /&lt;examen&gt;\.pdf/);
});

test('volver a detectar conserva revisiones y añade únicamente ejercicios nuevos', () => {
  const hash = 'a'.repeat(64);
  const existing = { id: `local-${hash}-2`, pageNumber: 1, exerciseNumber: 1, statement: 'Revisión conservada', needsReview: false };
  const exam = { hash, exercises: [existing] };
  const { additions } = mergeDetectedExercises(exam, [
    { pageNumber: 1, exerciseNumber: 1, statement: 'Texto OCR distinto' },
    { pageNumber: 2, exerciseNumber: 3.1, statement: 'Nuevo', points: 2.5 },
  ]);
  assert.equal(additions.length, 1);
  assert.equal(additions[0].id, `local-${hash}-1`);
  assert.equal(additions[0].needsReview, true);
  assert.equal(exam.exercises[0].statement, 'Revisión conservada');
  exam.exercises.push(...additions);
  assert.equal(mergeDetectedExercises(exam, additions).additions.length, 0);
});

test('recupera capturas en borradores vacíos sin modificar revisiones ni borradores editados', () => {
  const hash = 'd'.repeat(64);
  const blank = number => ({ id: `local-${hash}-${number}`, pageNumber: 1, exerciseNumber: number, topic: '', points: '', statement: '', hint: '', solution: '', finalAnswer: '', commonErrors: '', estimatedMinutes: '', solutionSource: '', needsReview: true });
  const exam = { hash, fileName: 'prueba.pdf', subject: 'matematicas', source: 'Prueba', year: 2026, session: 'ordinaria', pageCount: 2, exercises: [
    blank(1), blank(2), blank(3), blank(4), blank(5),
    { ...blank(6), pageNumber: 2, exerciseNumber: 3.1, statement: 'Mis notas' },
    { ...blank(7), pageNumber: 2, exerciseNumber: 3.2, capture: { top: 0.3, bottom: 0.5 }, needsReview: false },
  ] };
  const capture = { top: 0.2, bottom: 0.4 };
  const detected = [
    { pageNumber: 1, exerciseNumber: 1, capture },
    { pageNumber: 1, exerciseNumber: 2, capture },
    { pageNumber: 2, exerciseNumber: 3.1, capture },
    { pageNumber: 2, exerciseNumber: 3.2, capture },
  ];
  const { app, storage } = utils.loadApp(null, null, false, [], [], [exam]);
  app.loadLocalExams();
  const savedExam = app.getLocalExams()[0];
  app.finishLocalDetection(savedExam, { exercises: detected, needsOcr: false, usedOcr: true, warnings: [] });
  const saved = JSON.parse(storage.get(LIBRARY_KEY))[0].exercises;
  assert.deepEqual(saved[0].capture, capture);
  assert.deepEqual(saved[1].capture, capture);
  assert.equal(saved[2].capture, undefined);
  assert.equal(saved[5].statement, 'Mis notas');
  assert.equal(saved[5].capture, undefined);
  assert.deepEqual(saved[6].capture, { top: 0.3, bottom: 0.5 });
  assert.equal(saved[6].needsReview, false);
  assert.equal(saved.filter(item => item.pageNumber === 2 && item.exerciseNumber === 3.1 && item.capture).length, 1);
  app.finishLocalDetection(savedExam, { exercises: detected, needsOcr: false, usedOcr: true, warnings: [] });
  assert.equal(JSON.parse(storage.get(LIBRARY_KEY))[0].exercises.length, saved.length);
});

test('solo ofrece borrar un borrador manual vacío sin progreso', () => {
  const hash = 'e'.repeat(64);
  const empty = { id: `local-${hash}-1`, exerciseNumber: 1, pageNumber: 1, needsReview: true };
  const exam = { hash, exercises: [empty] };
  const options = { exams: [exam], selectedExam: hash, selectedExercise: empty.id, subjects: [], blocks: [], topics: [], subject: '', status: { busy: false, error: false, message: '' }, storageError: '' };
  assert.match(libraryView(options), /Eliminar borrador vacío/);
  assert.doesNotMatch(libraryView({ ...options, results: { [empty.id]: 'ok' } }), /Eliminar borrador vacío/);
  empty.statement = 'Trabajo que conservar';
  assert.doesNotMatch(libraryView(options), /Eliminar borrador vacío/);
});

test('elimina en bloque solo borradores vacíos tras confirmación y conserva ejercicios y progreso', () => {
  const hash = 'a'.repeat(64);
  const blank = number => ({ id: `local-${hash}-${number}`, exerciseNumber: number, pageNumber: 1, needsReview: true });
  const exam = { hash, fileName: 'prueba.pdf', subject: 'matematicas', source: 'Prueba', year: 2026, session: 'ordinaria', pageCount: 1, exercises: [
    blank(1), blank(2), blank(3), { ...blank(4), capture: { top: 0.1, bottom: 0.2 } },
    { ...blank(5), statement: 'Notas' }, { ...blank(6), needsReview: false }, blank(7),
  ] };
  const { app, storage } = utils.loadApp({ results: { [`local-${hash}-7`]: 'ok' } }, null, false, [], [], [exam]);
  app.loadLocalExams();
  app.selectLocalExam(hash, `local-${hash}-1`);
  assert.match(app.views.cargarExamenes(), /Eliminar borradores vacíos \(3\)/);
  app.setConfirm(false);
  app.deleteEmptyLocalDrafts();
  assert.equal(app.getLocalExams()[0].exercises.length, 7);
  app.setConfirm(true);
  app.deleteEmptyLocalDrafts();
  const remaining = JSON.parse(storage.get(LIBRARY_KEY))[0].exercises;
  assert.deepEqual(remaining.map(item => item.exerciseNumber), [4, 5, 6, 7]);
  assert.equal(app.state.results[`local-${hash}-7`], 'ok');
});

test('crear ejercicio manual reutiliza un borrador vacío en vez de añadir otro', () => {
  const hash = 'b'.repeat(64);
  const exam = { hash, fileName: 'prueba.pdf', subject: 'matematicas', source: 'Prueba', year: 2026, session: 'ordinaria', pageCount: 1, exercises: [
    { id: `local-${hash}-1`, exerciseNumber: 1, pageNumber: 1, needsReview: true },
  ] };
  const { app, storage } = utils.loadApp(null, null, false, [], [], [exam]);
  app.loadLocalExams();
  app.selectLocalExam(hash, exam.exercises[0].id);
  const addButton = {};
  app.document.querySelectorAll = selector => selector === '[data-local-add]' ? [addButton] : [];
  app.bind();
  addButton.onclick();
  assert.equal(app.getLocalExams()[0].exercises.length, 1);
  assert.equal(JSON.parse(storage.get(LIBRARY_KEY))[0].exercises.length, 1);
});

test('no cambia los borradores si falla el guardado al volver a detectar', () => {
  const hash = 'f'.repeat(64);
  const exam = { hash, fileName: 'prueba.pdf', subject: 'matematicas', source: 'Prueba', year: 2026, session: 'ordinaria', pageCount: 1, needsOcr: true, exercises: [
    { id: `local-${hash}-1`, pageNumber: 1, exerciseNumber: 1, needsReview: true },
  ] };
  const { app, storage } = utils.loadApp(null, null, false, [], [], [exam]);
  app.loadLocalExams();
  const savedExam = app.getLocalExams()[0];
  storage.set = () => { throw new Error('Sin espacio'); };
  app.finishLocalDetection(savedExam, { exercises: [
    { pageNumber: 1, exerciseNumber: 1, capture: { top: 0.1, bottom: 0.2 } },
    { pageNumber: 1, exerciseNumber: 2, capture: { top: 0.3, bottom: 0.4 } },
  ], needsOcr: false, usedOcr: true, warnings: [] });
  assert.equal(savedExam.exercises.length, 1);
  assert.equal(Object.hasOwn(savedExam.exercises[0], 'capture'), false);
  assert.equal(savedExam.needsOcr, true);
});

test('eliminar examen borra solo su PDF, ejercicios y progreso', async () => {
  const hash = 'a'.repeat(64);
  const otherHash = 'b'.repeat(64);
  const exam = { hash, exercises: [{ id: `local-${hash}-1` }] };
  const other = { hash: otherHash, exercises: [{ id: `local-${otherHash}-1` }] };
  const state = { results: { [`local-${hash}-1`]: 'ok', [`local-${hash}-9`]: 'bad', [`local-${otherHash}-1`]: 'bad', original: 'ok' }, exercise: `local-${hash}-1`, examSelected: [`local-${hash}-1`, 'original'], examSession: { ids: [`local-${hash}-1`] }, read: { funciones: true } };
  const items = new Map([['progress', JSON.stringify(state)], [LIBRARY_KEY, JSON.stringify([exam, other])]]);
  const storage = { getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, value), removeItem: key => items.delete(key) };
  const removed = [];
  const result = await deleteExamData(exam, [exam, other], state, storage, 'progress', async value => removed.push(value));
  assert.deepEqual(removed, [hash]);
  assert.deepEqual(result.exams, [other]);
  assert.deepEqual(result.state.results, { [`local-${otherHash}-1`]: 'bad', original: 'ok' });
  assert.equal(result.state.exercise, null);
  assert.deepEqual(result.state.examSelected, ['original']);
  assert.equal(result.state.examSession, null);
  assert.deepEqual(result.state.read, { funciones: true });
  assert.deepEqual(JSON.parse(items.get(LIBRARY_KEY)), [other]);
  assert.deepEqual(JSON.parse(items.get('progress')), result.state);
});

test('si falla el borrado del PDF o de la biblioteca se restaura el progreso', async () => {
  const hash = 'c'.repeat(64);
  const exam = { hash, exercises: [] };
  const state = { results: { [`local-${hash}-1`]: 'ok' }, exercise: null, examSelected: [], examSession: null };
  const previous = new Map([['progress', JSON.stringify(state)], [LIBRARY_KEY, JSON.stringify([exam])]]);
  for (const failLibrary of [false, true]) {
    const items = new Map(previous);
    const storage = {
      getItem: key => items.get(key) ?? null,
      setItem: (key, value) => {
        if (failLibrary && key === LIBRARY_KEY) throw new Error('Biblioteca bloqueada');
        items.set(key, value);
      },
      removeItem: key => items.delete(key),
    };
    let removeCalled = false;
    await assert.rejects(deleteExamData(exam, [exam], state, storage, 'progress', async () => {
      removeCalled = true;
      throw new Error('PDF bloqueado');
    }), /bloquead/);
    assert.equal(items.get('progress'), previous.get('progress'));
    assert.equal(items.get(LIBRARY_KEY), previous.get(LIBRARY_KEY));
    assert.equal(removeCalled, !failLibrary);
  }
});

test('avisa si no puede restaurar los datos tras fallar el borrado', async () => {
  const hash = 'e'.repeat(64);
  const exam = { hash, exercises: [] };
  const state = { results: {}, exercise: null, examSelected: [], examSession: null };
  const items = new Map([['progress', JSON.stringify(state)], [LIBRARY_KEY, JSON.stringify([exam])]]);
  let libraryWrites = 0;
  const storage = {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => {
      if (key === LIBRARY_KEY && ++libraryWrites === 2) throw new Error('No se pudo restaurar');
      items.set(key, value);
    },
    removeItem: key => items.delete(key),
  };
  await assert.rejects(deleteExamData(exam, [exam], state, storage, 'progress', async () => { throw new Error('PDF bloqueado'); }), AggregateError);
});

test('cancelar el borrado no modifica la biblioteca', async () => {
  const hash = 'd'.repeat(64);
  const exam = { hash, fileName: 'prueba.pdf', subject: 'matematicas', source: 'Prueba', year: 2026, session: 'ordinaria', pageCount: 1, exercises: [] };
  const { app, storage } = utils.loadApp(null, null, false, [], [], [exam]);
  app.loadLocalExams();
  app.selectLocalExam(hash, '');
  assert.match(app.views.cargarExamenes(), /Eliminar examen/);
  app.setConfirm(false);
  await app.deleteLocalExam();
  assert.deepEqual(JSON.parse(storage.get(LIBRARY_KEY)), [exam]);
});

test('recorta cada encabezado sin incluir el ejercicio ni el bloque siguientes', () => {
  const line = (text, top, bottom) => ({ text, top, bottom });
  const pages = [
    { height: 1000, lines: [line('Instrucciones', 50, 70), line('EJERCICIO 1. (2,5 puntos)', 200, 220), line('Enunciado 1', 230, 260), line('EJERCICIO 2. (2,5 puntos)', 400, 420), line('Enunciado 2', 430, 460)] },
    { height: 1000, lines: [line('EJERCICIO 3.1 (2,5 puntos)', 100, 120), line('Enunciado 3.1', 130, 150), line('EJERCICIO 3.2 (2,5 puntos)', 200, 220), line('Apartado', 230, 250), line('BLOQUE CON OPTATIVIDAD 2.', 300, 320), line('EJERCICIO 4.1 (2,5 puntos)', 400, 420), line('Enunciado 4.1', 430, 450), line('EJERCICIO 4.2 (2,5 puntos)', 500, 520), line('Enunciado 4.2', 530, 550)] },
  ];
  const found = splitExerciseCaptures(pages);
  assert.deepEqual(found.map(item => item.exerciseNumber), [1, 2, 3.1, 3.2, 4.1, 4.2]);
  assert.deepEqual(found.map(item => item.pageNumber), [1, 1, 2, 2, 2, 2]);
  assert.ok(found.every(item => item.points === 2.5 && item.capture.top < item.capture.bottom));
  assert.ok(found[0].capture.bottom < found[1].capture.top);
  assert.ok(found[3].capture.bottom < 0.3);
});

test('una captura revisada se practica sin transcripción ni solución', () => {
  const hash = 'c'.repeat(64);
  const exercise = { id: `local-${hash}-1`, exerciseNumber: 1, pageNumber: 1, topic: 'funciones', points: '', statement: '', solution: '', capture: { top: 0.2, bottom: 0.4 }, needsReview: false };
  const exam = { hash, fileName: 'captura.pdf', subject: 'matematicas', source: 'Prueba', year: 2026, session: 'ordinaria', pageCount: 1, exercises: [exercise] };
  const { app } = utils.loadApp(null, null, false, [], [], [exam]);
  app.loadLocalExams();
  assert.deepEqual(reviewErrors(exam, exercise, app.topics, app.blocks), []);
  app.state.topic = 'funciones';
  app.state.exercise = exercise.id;
  assert.match(app.views.ejercicios(), /data-capture=/);
  assert.match(app.views.ejercicios(), /no tiene solución añadida/);
  assert.match(app.views.ejercicios(), /He fallado/);
  const invalid = { ...exercise, capture: { top: 0.9, bottom: 0.2 } };
  assert.match(reviewErrors(exam, invalid, app.topics, app.blocks).join(' '), /recorte no es válido/);
  const markup = libraryView({ exams: [exam], selectedExam: hash, selectedExercise: exercise.id, subjects: [], blocks: app.blocks, topics: app.topics, subject: 'matematicas', status: { busy: false, error: false, message: '' }, storageError: '' });
  assert.match(markup, /Solución \(opcional\)/);
  assert.doesNotMatch(markup, /name="statement"/);
});
