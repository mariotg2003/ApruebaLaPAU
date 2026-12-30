import { emptyManualDrafts, isEmptyManualDraft } from './library.js';

function text(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function attr(value) {
  return text(value).replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function libraryView({ exams, selectedExam, selectedExercise, subjects, blocks, topics, subject, status, storageError, results = {} }) {
  const exam = exams.find(item => item.hash === selectedExam);
  const exercise = exam?.exercises.find(item => item.id === selectedExercise);
  const disabled = status.busy || storageError ? 'disabled' : '';
  const emptyDraftCount = exam ? emptyManualDrafts(exam, results).length : 0;
  const upload = `<section class="card exam-upload-card">
    <h3>Importar PDF</h3>
    <p class="small">El archivo se procesa y se guarda únicamente en este equipo. Revisa cada ejercicio antes de añadirlo.</p>
    <form id="exam-upload-form" class="exam-form">
      <label>Archivo PDF<input type="file" name="pdf" accept=".pdf,application/pdf" required ${disabled}></label>
      <div class="exam-form-grid">
        <label>Asignatura<select name="subject" ${disabled}>${subjects.map(item => `<option value="${attr(item.id)}" ${item.id === subject ? 'selected' : ''}>${text(item.title)}</option>`).join('')}</select></label>
        <label>Año<input type="number" name="year" min="1900" max="2100" value="${new Date().getFullYear()}" required ${disabled}></label>
        <label>Convocatoria<select name="session" ${disabled}><option value="ordinaria">Ordinaria</option><option value="extraordinaria">Extraordinaria</option></select></label>
      </div>
      <label>Fuente oficial<input name="source" placeholder="Ej.: PAU Andalucía 2025 ordinaria" required ${disabled}></label>
      <button class="btn primary" type="submit" ${disabled}>Seleccionar y procesar examen</button>
    </form>
    <div class="exam-import-status ${status.error || storageError ? 'error' : ''}" role="${status.error || storageError ? 'alert' : 'status'}" aria-live="polite">
      ${status.busy ? '<span class="exam-spinner" aria-hidden="true"></span>' : ''}<span>${text(storageError || status.message)}</span>
    </div>
    ${status.busy ? '<div class="exam-loading" aria-hidden="true"><i></i><i></i><i></i></div>' : ''}
  </section>`;
  const list = `<section class="card"><h3>Mis exámenes</h3>${exams.length
    ? `<div class="exam-list">${exams.map(item => `<button class="exam-list-item ${item.hash === selectedExam ? 'active' : ''}" data-local-exam="${attr(item.hash)}"><b>${text(item.fileName)}</b><span>${text(item.year)} · ${text(item.session)} · ${item.exercises.filter(entry => !entry.needsReview).length}/${item.exercises.length} revisados</span></button>`).join('')}</div>`
    : '<p class="small">Todavía no has cargado ningún examen.</p>'}</section>`;
  if (!exam) return upload + list;
  const picker = `<section class="card"><div class="row"><h3>Revisar ${text(exam.fileName)}</h3><div><button class="btn" data-local-redetect ${disabled}>Volver a detectar ejercicios</button> <button class="btn" data-local-add ${disabled}>Crear ejercicio manual</button>${emptyDraftCount ? ` <button class="btn danger" data-local-delete-empty ${disabled}>Eliminar borradores vacíos (${emptyDraftCount})</button>` : ''} <button class="btn danger" data-local-delete-exam ${disabled}>Eliminar examen</button></div></div>
    <p class="small">${text(exam.source)} · ${text(exam.year)} ${text(exam.session)}. ${exam.needsOcr ? 'No se pudieron analizar todas las páginas; puedes añadir ejercicios manualmente.' : 'Comprueba que cada recorte incluye el ejercicio completo.'}</p>
    ${exam.exercises.length ? `<div class="exam-list">${exam.exercises.map(item => `<button class="exam-list-item ${item.id === selectedExercise ? 'active' : ''}" data-local-exercise="${attr(item.id)}"><b>Ejercicio ${text(item.exerciseNumber)}</b><span>${item.needsReview ? (item.capture ? 'Captura pendiente de revisión' : 'Borrador manual sin captura') : 'Añadido a ejercicios'} · página ${text(item.pageNumber)}</span></button>`).join('')}</div>` : '<p class="small">No se detectaron ejercicios. Puedes crearlos manualmente.</p>'}</section>`;
  if (!exercise) return upload + list + picker;
  const topicOptions = topics.filter(item => blocks.some(block => block.id === item.block && block.subject === exam.subject));
  const locked = !exercise.needsReview;
  const fieldsDisabled = locked ? 'disabled' : '';
  const capture = !!exercise.capture;
  const review = `<section class="card"><div class="row"><h3>Ejercicio ${text(exercise.exerciseNumber)}</h3><span class="badge ${locked ? 'ok' : ''}">${locked ? 'Revisado' : 'Borrador'}</span></div>
    <p class="small">${capture ? 'Revisa la captura y selecciona un tema. La solución es opcional.' : 'Los cambios del borrador se guardan automáticamente. Las fórmulas pueden escribirse como texto o MathML.'}</p>
    <div class="exam-review-grid"><div>
      <form id="local-review-form" class="exam-form">
        <div class="exam-form-grid"><label>Página del PDF<input type="number" name="pageNumber" min="1" max="${exam.pageCount}" value="${attr(exercise.pageNumber)}" required ${capture ? 'disabled' : fieldsDisabled}></label>
        <label>Tema<select name="topic" required ${fieldsDisabled}><option value="">Selecciona un tema</option>${topicOptions.map(item => `<option value="${attr(item.id)}" ${item.id === exercise.topic ? 'selected' : ''}>${text(item.title)}</option>`).join('')}</select></label>
        <label>Puntos<input type="number" name="points" min="0.01" step="0.01" value="${attr(exercise.points)}" ${capture ? '' : 'required'} ${fieldsDisabled}></label></div>
        ${capture ? `<label>Solución (opcional)<textarea name="solution" rows="4" ${fieldsDisabled}>${text(exercise.solution)}</textarea></label>` : `
        <label>Enunciado<textarea name="statement" rows="7" required ${fieldsDisabled}>${text(exercise.statement)}</textarea></label>
        <label>Pista<textarea name="hint" rows="2" required ${fieldsDisabled}>${text(exercise.hint)}</textarea></label>
        <label>Solución paso a paso<textarea name="solution" rows="4" required ${fieldsDisabled}>${text(exercise.solution)}</textarea></label>
        <label>Respuesta final<textarea name="finalAnswer" rows="2" required ${fieldsDisabled}>${text(exercise.finalAnswer)}</textarea></label>
        <label>Errores frecuentes<textarea name="commonErrors" rows="2" required ${fieldsDisabled}>${text(exercise.commonErrors)}</textarea></label>
        <div class="exam-form-grid"><label>Minutos estimados<input type="number" name="estimatedMinutes" min="1" value="${attr(exercise.estimatedMinutes)}" required ${fieldsDisabled}></label>
        <label>Fuente de la solución<select name="solutionSource" required ${fieldsDisabled}><option value="">Selecciona una opción</option><option value="oficial" ${exercise.solutionSource === 'oficial' ? 'selected' : ''}>Oficial</option><option value="elaborada" ${exercise.solutionSource === 'elaborada' ? 'selected' : ''}>Elaborada</option></select></label></div>`}
        ${locked ? '<button type="button" class="btn" data-local-edit>Editar y volver a revisar</button>' : `<label class="exam-confirm"><input type="checkbox" name="reviewed"> ${capture ? 'He comprobado que la captura incluye el ejercicio completo.' : 'He comprobado el enunciado, fórmulas, puntuación y solución con el original.'}</label><button type="submit" class="btn primary">Validar y añadir a ejercicios</button>`}
        ${isEmptyManualDraft(exercise) && !Object.hasOwn(results, exercise.id) ? `<button type="button" class="btn danger" data-local-delete ${disabled}>Eliminar borrador vacío</button>` : ''}
        <p id="local-review-status" class="small" role="status" aria-live="polite"></p>
      </form></div>
      <div class="exam-preview"><h4>${capture ? 'Captura del ejercicio' : 'PDF original'} · página ${text(exercise.pageNumber)}</h4>${capture ? '<button type="button" class="btn" data-preview-full>Ver página completa</button>' : ''}<p id="exam-preview-status" class="small" role="status">Cargando página…</p><canvas id="exam-pdf-canvas" aria-label="${capture ? 'Captura del ejercicio' : 'Página del examen original'}"></canvas></div>
    </div></section>`;
  return upload + list + picker + review;
}

