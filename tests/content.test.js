import assert from 'node:assert/strict';
import test from 'node:test';
import utils from './utils.cjs';

const { loadApp } = utils;

test('conserva asignaturas, bloques, temas y ejercicios de la PWA', () => {
  const { app } = loadApp();
  assert.deepEqual([...app.subjects].map(subject => subject.id), ['matematicas', 'fisica']);
  assert.equal(app.blocks.length, 8);
  assert.equal(app.blocks.filter(block => block.subject === 'matematicas').length, 4);
  assert.equal(app.blocks.filter(block => block.subject === 'fisica').length, 4);
  assert.equal(app.topics.length, 27);
  assert.equal(app.exercises.length, 87);
});

test('cada tema conserva teoría, ejemplo, fórmulas y mini-test', () => {
  const { app } = loadApp();
  const topicIds = app.topics.map(topic => topic.id);
  const exerciseIds = app.exercises.map(exercise => exercise.id);

  assert.equal(new Set(topicIds).size, topicIds.length);
  assert.equal(new Set(exerciseIds).size, exerciseIds.length);
  for (const topic of app.topics) {
    assert.ok(topic.idea, `${topic.id}: falta idea clave`);
    assert.ok(topic.method.length, `${topic.id}: falta método`);
    assert.ok(topic.errors.length, `${topic.id}: faltan errores típicos`);
    assert.ok(app.formulaCards[topic.id]?.length, `${topic.id}: faltan fórmulas`);
    assert.ok(app.examples[topic.id], `${topic.id}: falta ejemplo`);
    assert.ok(app.checks[topic.id], `${topic.id}: falta mini-test`);
  }
  for (const exercise of app.exercises) {
    assert.ok(topicIds.includes(exercise.topic), `${exercise.id}: tema inexistente`);
  }
});

test('mantiene fórmulas MathML y la clave de progreso existente', () => {
  const { app } = loadApp();
  assert.equal(app.key, 'pau-analisis-v1');
  assert.ok(app.formulaCards.integrales.some(([label, markup]) =>
    label.includes('compuesta') && markup.includes('<math')));
});

test('lee el progreso guardado anteriormente sin cambiar su contenido', () => {
  const previous = {
    view: 'progreso',
    subject: 'fisica',
    block: 'ondas',
    topic: 'mas',
    read: { funciones: true },
    results: { f1: 'ok' },
  };
  const { app } = loadApp(previous);
  assert.equal(app.key, 'pau-analisis-v1');
  assert.deepEqual(JSON.parse(JSON.stringify(app.state.read)), previous.read);
  assert.deepEqual(JSON.parse(JSON.stringify(app.state.results)), previous.results);
  assert.equal(app.state.view, previous.view);
  assert.equal(app.state.subject, previous.subject);
});

test('importa progreso validado y rechaza JSON que no contiene progreso', () => {
  const { app } = loadApp();
  const restored = app.normalizeImportedProgress({
    view: 'progreso',
    subject: 'fisica',
    block: 'ondas',
    topic: 'mas',
    level: 'PAU',
    read: { mas: true },
    results: { fo1: 'ok' },
  });
  assert.equal(restored.subject, 'fisica');
  assert.equal(restored.block, 'ondas');
  assert.equal(restored.topic, 'mas');
  assert.deepEqual(JSON.parse(JSON.stringify(restored.read)), { mas: true });
  assert.throws(() => app.normalizeImportedProgress({}), /progreso PAU válido/);
});
