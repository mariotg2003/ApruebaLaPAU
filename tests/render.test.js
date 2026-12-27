import assert from 'node:assert/strict';
import test from 'node:test';
import utils from './utils.cjs';

const { loadApp } = utils;

test('renderiza las cinco vistas para ambas asignaturas sin valores undefined', () => {
  const { app } = loadApp();
  for (const subject of ['matematicas', 'fisica']) {
    app.setSubject(subject);
    for (const viewName of ['inicio', 'teoria', 'ejercicios', 'repaso', 'progreso']) {
      const markup = app.views[viewName]();
      assert.ok(markup.length, `${subject}/${viewName}: vista vacía`);
      assert.ok(!markup.includes('undefined'), `${subject}/${viewName}: contiene undefined`);
    }
  }
});

test('se puede abrir la teoría de cada tema en su asignatura y bloque', () => {
  const { app } = loadApp();
  for (const topic of app.topics) {
    app.setTopic(topic.id);
    const markup = app.views.teoria();
    assert.ok(markup.includes(`<h2>${topic.title}</h2>`), `${topic.id}: no abre su teoría`);
    assert.equal(app.state.block, topic.block);
    assert.equal(
      app.state.subject,
      app.blocks.find(block => block.id === topic.block).subject,
    );
  }

  app.setTopic('integrales');
  const integrals = app.views.teoria();
  assert.ok(integrals.includes('decision-flow'));
  assert.ok(integrals.includes('<math'));
});

test('abrir un tema detiene el clic para que no seleccione otro tema', () => {
  const { app } = loadApp();
  const button = { dataset: { openTopic: 'integrales' } };
  app.document.querySelectorAll = selector =>
    selector === '[data-open-topic]' ? [button] : [];
  app.bind();
  let propagationStopped = false;

  button.onclick({
    stopPropagation() {
      propagationStopped = true;
    },
  });

  assert.equal(propagationStopped, true);
  assert.equal(app.state.view, 'teoria');
  assert.equal(app.state.topic, 'integrales');
});

test('seleccionar un bloque al tocarlo actualiza el tema y el progreso activo', () => {
  const { app } = loadApp();
  const button = {
    dataset: { block: 'algebra' },
    addEventListener(type, handler) { this[type] = handler; },
  };
  app.document.querySelectorAll = selector =>
    selector === '[data-block]' ? [button] : [];
  app.bind();

  button.pointerup({ isPrimary: true });

  assert.equal(app.state.block, 'algebra');
  assert.equal(app.state.topic, 'matrices');
});

test('los bloques también se pueden seleccionar con teclado', () => {
  const { app } = loadApp();
  const button = {
    dataset: { block: 'algebra' },
    addEventListener(type, handler) { this[type] = handler; },
  };
  app.document.querySelectorAll = selector =>
    selector === '[data-block]' ? [button] : [];
  app.bind();

  button.click({ detail: 0 });

  assert.equal(app.state.block, 'algebra');
  assert.equal(app.state.topic, 'matrices');
});

test('seleccionar un bloque no activa el selector de asignatura del documento', () => {
  const { app } = loadApp();
  const body = app.document.body;
  const subjectButton = { dataset: { subject: 'matematicas' } };
  const blockButton = {
    dataset: { block: 'algebra' },
    addEventListener(type, handler) { this[type] = handler; },
  };
  app.document.querySelectorAll = selector => {
    if (selector === '.subject-tabs [data-subject]') return [subjectButton];
    if (selector === '[data-subject]') return [subjectButton, body];
    if (selector === '[data-block]') return [blockButton];
    return [];
  };
  app.bind();

  blockButton.pointerup({ isPrimary: true });
  body.onclick?.();

  assert.equal(app.state.block, 'algebra');
});

test('cambiar de asignatura selecciona su primer bloque y tema', () => {
  const { app } = loadApp();
  const body = app.document.body;
  const subjectButton = { dataset: { subject: 'fisica' } };
  app.document.querySelectorAll = selector =>
    selector === '.subject-tabs [data-subject]' ? [subjectButton] : [];
  app.bind();

  subjectButton.onclick();

  assert.equal(app.state.subject, 'fisica');
  assert.equal(app.state.block, 'gravitatorio');
  assert.equal(app.state.topic, 'gravitacion');
  assert.equal(body.onclick, undefined);
});

test('cambiar de vista desplaza la nueva pantalla al principio', () => {
  const { app } = loadApp();
  const button = { dataset: { view: 'ejercicios' } };
  app.document.querySelectorAll = selector =>
    selector === '[data-view]' ? [button] : [];
  app.bind();

  button.onclick();

  assert.equal(app.state.view, 'ejercicios');
  assert.deepEqual([...app.scrollCalls.at(-1)], [0, 0]);
});

test('el modo oscuro se puede alternar y la preferencia queda guardada', () => {
  const { app, storage } = loadApp();
  const button = {};
  app.document.querySelectorAll = selector =>
    selector === '[data-theme-toggle]' ? [button] : [];
  app.bind();

  button.onclick();

  assert.equal(app.getTheme(), 'dark');
  assert.equal(storage.get('pau-theme-v1'), 'dark');
  assert.equal(app.document.body.dataset.theme, 'dark');
  assert.match(app.views.inicio(), /Cambiar a modo claro/);

  button.onclick();

  assert.equal(app.getTheme(), 'light');
  assert.equal(storage.get('pau-theme-v1'), 'light');
  assert.equal(app.document.body.dataset.theme, 'light');
});

test('sin preferencia guardada, el tema inicial sigue el sistema', () => {
  const { app } = loadApp(null, null, true);

  assert.equal(app.getTheme(), 'system');
  assert.equal(app.resolvedTheme(), 'dark');
});

