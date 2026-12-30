export const LIBRARY_KEY = 'pau-examenes-locales-v1';

export function isEmptyManualDraft(item) {
  const fields = ['topic', 'points', 'statement', 'hint', 'solution', 'finalAnswer', 'commonErrors', 'estimatedMinutes', 'solutionSource'];
  return item.needsReview === true && !item.capture && fields.every(field => item[field] == null || String(item[field]).trim() === '');
}

export function emptyManualDrafts(exam, results) {
  return exam.exercises.filter(item => isEmptyManualDraft(item) && !Object.hasOwn(results, item.id));
}

export async function deleteExamData(exam, exams, state, storage, progressKey, removePdf) {
  const previousProgress = storage.getItem(progressKey);
  const previousLibrary = storage.getItem(LIBRARY_KEY);
  const prefix = `local-${exam.hash}-`;
  const results = Object.fromEntries(Object.entries(state.results).filter(([id]) => !id.startsWith(prefix)));
  const nextState = {
    ...state,
    results,
    exercise: typeof state.exercise === 'string' && state.exercise.startsWith(prefix) ? null : state.exercise,
    examSelected: state.examSelected.filter(id => !id.startsWith(prefix)),
    examSession: state.examSession?.ids.some(id => id.startsWith(prefix)) ? null : state.examSession,
  };
  const remaining = exams.filter(item => item.hash !== exam.hash);
  let progressSaved = false;
  let librarySaved = false;
  try {
    storage.setItem(progressKey, JSON.stringify(nextState));
    progressSaved = true;
    storage.setItem(LIBRARY_KEY, JSON.stringify(remaining));
    librarySaved = true;
    await removePdf(exam.hash);
  } catch (error) {
    const rollbackErrors = [];
    for (const [saved, key, value] of [[librarySaved, LIBRARY_KEY, previousLibrary], [progressSaved, progressKey, previousProgress]]) {
      if (!saved) continue;
      try {
        if (value === null) storage.removeItem(key);
        else storage.setItem(key, value);
      } catch (rollbackError) {
        rollbackErrors.push(rollbackError);
      }
    }
    if (rollbackErrors.length) throw new AggregateError([error, ...rollbackErrors], 'No se pudo completar el borrado ni restaurar todos los datos guardados.');
    throw error;
  }
  return { exams: remaining, state: nextState };
}

export function mergeDetectedExercises(exam, detected) {
  const ids = new Set(exam.exercises.map(item => item.id));
  const seen = new Set();
  const additions = [];
  const attachments = [];
  let next = 1;
  for (const item of detected) {
    const key = `${item.pageNumber}:${item.exerciseNumber}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const matches = exam.exercises.filter(existing => `${existing.pageNumber}:${existing.exerciseNumber}` === key);
    if (!item.capture && matches.length) continue;
    if (matches.some(existing => existing.capture || existing.needsReview === false)) continue;
    const empty = matches.filter(isEmptyManualDraft);
    if (item.capture && empty.length === 1) {
      attachments.push({ exercise: empty[0], capture: item.capture });
      continue;
    }
    while (ids.has(`local-${exam.hash}-${next}`)) next++;
    const id = `local-${exam.hash}-${next++}`;
    additions.push({
      id, exerciseNumber: item.exerciseNumber, pageNumber: item.pageNumber,
      points: item.points ?? '', statement: item.statement, capture: item.capture, topic: '', hint: '',
      solution: '', finalAnswer: '', commonErrors: '', estimatedMinutes: '',
      solutionSource: '', needsReview: true,
    });
    ids.add(id);
  }
  return { additions, attachments };
}

export function reviewErrors(exam, exercise, topics, blocks) {
  const errors = [];
  const text = value => typeof value === 'string' && value.trim().length > 0;
  const topic = topics.find(item => item.id === exercise.topic);
  const block = blocks.find(item => item.id === topic?.block);
  if (!topic || block?.subject !== exam.subject) errors.push('Selecciona un tema de la asignatura.');
  if (!Number.isInteger(Number(exercise.pageNumber)) || Number(exercise.pageNumber) < 1 || Number(exercise.pageNumber) > exam.pageCount) errors.push('Selecciona una página válida.');
  if (!text(exam.source)) errors.push('Indica la fuente del examen.');
  if (exercise.capture) {
    if (!Number.isFinite(exercise.capture.top) || !Number.isFinite(exercise.capture.bottom) || exercise.capture.top < 0 || exercise.capture.bottom > 1 || exercise.capture.bottom <= exercise.capture.top) errors.push('El recorte no es válido.');
    return errors;
  }
  if (!text(exercise.statement)) errors.push('Completa el enunciado.');
  if (!Number.isFinite(Number(exercise.points)) || !(Number(exercise.points) > 0)) errors.push('Indica una puntuación mayor que cero.');
  if (!text(exercise.hint)) errors.push('Completa la pista.');
  if (!text(exercise.solution)) errors.push('Completa la solución paso a paso.');
  if (!text(exercise.finalAnswer)) errors.push('Completa la respuesta final.');
  if (!text(exercise.commonErrors)) errors.push('Indica al menos un error frecuente.');
  if (!Number.isFinite(Number(exercise.estimatedMinutes)) || !(Number(exercise.estimatedMinutes) > 0)) errors.push('Indica el tiempo estimado.');
  if (!['oficial', 'elaborada'].includes(exercise.solutionSource)) errors.push('Indica la procedencia de la solución.');
  return errors;
}

export function toPracticeExercise(exam, exercise) {
  return {
    ...exercise,
    subject: exam.subject,
    year: exam.year,
    session: exam.session,
    source: exam.source,
    level: 'Examen real',
    imported: true,
    localImported: true,
    title: `Ejercicio ${exercise.exerciseNumber}`,
    prompt: exercise.statement,
    solution: [exercise.solution, exercise.finalAnswer].filter(Boolean).join('\n'),
  };
}
