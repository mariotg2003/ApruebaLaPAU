const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { LIBRARY_KEY, deleteExamData, emptyManualDrafts, isEmptyManualDraft, mergeDetectedExercises, reviewErrors, toPracticeExercise } = require('../src/exams/library.js');
const { libraryView } = require('../src/exams/library-view.js');

function loadApp(storedProgress = null, storedTheme = null, systemDark = false, realExams = [], realExamFormats = [], desktopLibrary = null) {
  const projectRoot = path.resolve(__dirname, '..');
  const appPath = path.join(projectRoot, 'src', 'main.js');
  const source = fs.readFileSync(appPath, 'utf8');
  const start = source.indexOf('\nconst TOPICS=');
  const stop = source.indexOf('\nconst isNativeApp=');
  if (start < 0 || stop < 0) {
    throw new Error('No se pudieron localizar los datos y vistas de la app.');
  }

  const storage = new Map();
  const scrollCalls = [];
  if (storedProgress !== null) {
    storage.set('pau-analisis-v1', JSON.stringify(storedProgress));
  }
  if (storedTheme !== null) {
    storage.set('pau-theme-v1', storedTheme);
  }
  if (desktopLibrary !== null) {
    storage.set(LIBRARY_KEY, typeof desktopLibrary === 'string' ? desktopLibrary : JSON.stringify(desktopLibrary));
  }
  const context = {
    console,
    REAL_EXAMS: realExams,
    REAL_EXAM_FORMATS: realExamFormats,
    LIBRARY_KEY,
    deleteExamData,
    emptyManualDrafts,
    isEmptyManualDraft,
    mergeDetectedExercises,
    reviewErrors,
    toPracticeExercise,
    libraryView,
    scrollCalls,
    confirm: () => true,
    isTauri: () => desktopLibrary !== null,
    window: {
      scrollTo: (...args) => scrollCalls.push(args),
      matchMedia: () => ({ matches: systemDark }),
    },
    document: {
      body: { dataset: {} },
      getElementById: id => id === 'app' ? { innerHTML: '' } : null,
      querySelector: () => null,
      querySelectorAll: () => [],
    },
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key),
    },
  };
  vm.createContext(context);
  const testExports = `
    globalThis.pauTest = {
      document,
      scrollCalls,
      subjects: SUBJECTS,
      blocks: BLOCKS,
      topics: TOPICS,
      exercises: EXERCISES,
      formulaCards: FORMULA_CARDS,
      examples: THEORY_EXAMPLES,
      checks: THEORY_CHECKS,
      key: KEY,
      state,
      getTheme() { return theme; },
      resolvedTheme,
      bind,
      filtered,
      validExamSelection,
      startExam,
      finishExpiredExam,
      normalizeImportedProgress,
      loadLocalExams,
      saveLocalExams,
      finishLocalDetection,
      deleteEmptyLocalDrafts,
      deleteLocalExam,
      getLocalExams() { return localExams; },
      selectLocalExam(hash, id) { selectedLocalExam = hash; selectedLocalExercise = id; },
      setConfirm(value) { globalThis.confirm = () => value; },
      setSubject(id) {
        state.subject = id;
        const block = BLOCKS.find(item => item.subject === id);
        state.block = block.id;
        state.topic = TOPICS.find(item => item.block === block.id).id;
      },
      setTopic(id) {
        const topic = TOPICS.find(item => item.id === id);
        state.topic = topic.id;
        state.block = topic.block;
        state.subject = BLOCKS.find(item => item.id === topic.block).subject;
      },
      views: {
        inicio: viewInicio,
        teoria: viewTeoria,
        ejercicios: viewEjercicios,
        repaso: viewRepaso,
        progreso: viewProgreso,
        cargarExamenes: viewLocalExams,
      },
    };
  `;
  vm.runInContext(source.slice(start, stop) + testExports, context, {
    filename: appPath,
  });
  return { app: context.pauTest, storage };
}

module.exports = { loadApp };
