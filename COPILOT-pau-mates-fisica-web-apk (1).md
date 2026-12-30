# COPILOT — PAU Mates y Física: proyecto web + APK Android

## Prompt para pegar en Copilot

> Lee este archivo completo y construye el proyecto en esta carpeta. Parte del código fuente de la PWA v0.9 que te daré en `fuente-v0.9/` y no reescribas el contenido educativo desde cero: conserva temas, ejercicios, IDs, diseño y progreso. Crea un proyecto web con Vite + HTML/CSS/JavaScript vanilla, compílalo en local y añade Capacitor para generar una APK Android instalable. Trabaja por fases, ejecuta las comprobaciones de cada fase y no des por terminada una fase si no compila. Al final dime exactamente dónde están la web compilada, la APK debug, si la firmas la APK/AAB release, y cómo importar exámenes reales en PDF para convertirlos en ejercicios clasificados.

---

## 1. Objetivo

Convertir la PWA actual **PAU Mates y Física v0.9** en un proyecto mantenible con dos salidas desde el mismo código:

1. **Web/PWA** ejecutable y compilable en local, sin hosting.
2. **APK Android** instalable directamente en el móvil de Mario, generada con Capacitor + Android Studio/Gradle.
3. **Importador de exámenes reales** en PDF que genere ejercicios clasificados por asignatura, bloque y tema, con revisión obligatoria antes de entrar en la app.

La APK debe llevar la app dentro del paquete y funcionar sin depender de que la web esté publicada. La web y la APK comparten interfaz, contenido y lógica.

No es una app para Google Play en esta fase. Primero se entrega una APK debug instalable; después, opcionalmente, una release firmada y un AAB.

---

## 2. Material de partida obligatorio

Mario entregará el ZIP `PAU-Mates-Fisica-PWA-v0.9-android.zip`. Descomprímelo en:

```text
fuente-v0.9/
  index.html
  styles.css
  app.js
  manifest.webmanifest
  sw.js
  icon.svg
  icon-192.png
  icon-512.png
  icon-maskable-512.png
  apple-touch-icon.png
  README.md
```

Reglas:

- `fuente-v0.9/app.js` es la fuente de verdad del contenido: asignaturas, bloques, temas, teoría, fórmulas, ejemplos, mini-tests y ejercicios.
- No inventes otro temario ni resumas el contenido.
- No cambies los IDs de temas ni ejercicios.
- No cambies la clave de progreso `pau-analisis-v1` sin migración automática.
- Conserva el diseño v0.8/v0.9: minimalista, móvil primero, Matemáticas en verde `∑` y Física en violeta `λ`.
- Si refactorizas `app.js` en módulos, hazlo mecánicamente y demuestra con tests que siguen existiendo **27 temas y 87 ejercicios**.

---

## 3. Stack cerrado

- **Web:** Vite + HTML + CSS + JavaScript vanilla. Sin React, Vue ni Angular.
- **PWA:** manifest + service worker solo en la versión web.
- **Android:** Capacitor + proyecto Android de Android Studio/Gradle.
- **Datos:** locales en el dispositivo con `localStorage`. Sin backend, sin login y sin base de datos en esta fase.
- **Hosting web:** ninguno. Mario ha descartado Cloudflare Pages para este proyecto; no propongas ni configures hosting salvo que lo pida expresamente.
- **Package ID Android:** `es.mariotg.pau`
- **Nombre visible:** `PAU Mates y Física`
- **Nombre corto/launcher:** `PAU`
- **Versión inicial:** `versionName 0.9.0`, `versionCode 9`

No añadas analítica, publicidad, cuentas, sincronización ni permisos Android innecesarios.

---

## 4. Estructura final del proyecto

```text
pau-mates-fisica/
  COPILOT-pau-mates-fisica-web-apk.md
  fuente-v0.9/                  # copia intacta de partida, no editar
  examenes-reales/              # PDF oficiales, borradores, validados y recortes
  tools/import-exams/           # importador de exámenes reales
  package.json
  vite.config.js
  capacitor.config.ts
  index.html
  public/
    manifest.webmanifest
    sw.js
    icon.svg
    icon-192.png
    icon-512.png
    icon-maskable-512.png
    apple-touch-icon.png
  src/
    main.js
    styles.css
    data/
      subjects.js
      topics.js
      formulas.js
      exercises.js
      real-exams/               # ejercicios reales validados
    app/
      state.js
      render.js
      views.js
      theory.js
      exercises.js
      real-exams/               # ejercicios reales validados
  tests/
    content.test.js
    render.test.js
  android/                      # generado por Capacitor
  dist/                         # salida web, no editar a mano
  README.md
  .gitignore
```

Si separar `app.js` en módulos pone en riesgo el contenido, se acepta una primera versión con `src/main.js` conteniendo la lógica migrada, pero los datos deben quedar separados o claramente delimitados para poder añadir temas sin tocar la interfaz.

---

## 5. Contenido que debe conservarse

### Matemáticas II — verde, símbolo `∑`, color principal `#0f766e`

Bloques:

1. Análisis: Funciones; Límites y continuidad; Derivadas; Aplicaciones de la derivada; Integrales; Áreas.
2. Álgebra: Matrices; Determinantes y rango; Sistemas de ecuaciones.
3. Geometría: Vectores; Rectas y planos; Distancias, ángulos y volúmenes.
4. Probabilidad y Estadística: Probabilidad y Bayes; Distribución binomial; Distribución normal.

Total Matemáticas: **15 temas y 51 ejercicios**.

En Integrales debe conservarse especialmente:

- Todas las fórmulas PAU, incluidas compuestas con `f(x)` y `f′(x)`.
- Lista guiada de una columna agrupada por Básicas, Trigonométricas, Inversas, Compuestas con `f(x)` y Métodos.
- Buscador y filtros de fórmulas.
- En cada fórmula: cuándo usarla y ejemplo rápido.
- Guía para decidir entre inmediata, ajuste de constante, cambio de variable y por partes.
- Regla ALPES y comparación de casos confusos.

### Física — violeta, símbolo `λ`, color principal `#6d28d9`

Bloques:

1. A · Campo gravitatorio: Gravitación y campo; Satélites y Kepler; Dinámica, trabajo y energía.
2. B · Campo electromagnético: Campo eléctrico; Campo magnético; Inducción electromagnética.
3. C · Vibraciones y ondas: MAS; Ondas y sonido; Óptica geométrica.
4. D · Física moderna: Física cuántica; Física nuclear; Relatividad y partículas.

Total Física: **12 temas y 36 ejercicios**.

### Total obligatorio

- **27 temas**
- **87 ejercicios**
- Cada tema con idea clave, fórmulas, método paso a paso, ejemplo guiado, errores típicos y mini-test.
- Ejercicios por niveles Base, PAU y Examen real, con pista y solución.
- Fórmulas renderizadas con MathML nativo, perfectamente legibles en móvil. No sustituyas MathML por imágenes ni por texto plano salvo que demuestres que el resultado se ve igual o mejor.

---

## 6. Diseño y accesibilidad

Conservar el diseño v0.8/v0.9:

- Minimalista, sin degradados decorativos ni sombras innecesarias.
- Desde el primer vistazo: tarjeta grande verde `∑ Matemáticas II` y tarjeta grande violeta `λ Física`.
- El color de la asignatura tiñe cabecera, bloques, temas, botones, fórmulas, progreso y navegación.
- Una columna en móvil para asignaturas, bloques, temas, filtros y acciones.
- Botones, selectores y navegación con altura táctil mínima de 48 px.
- Texto base legible, contraste suficiente y foco visible.
- Navegación inferior fija: Inicio, Teoría, Ejercicios, Repaso y Progreso, con símbolo y etiqueta.
- Respetar `prefers-reduced-motion` y modo oscuro del sistema.
- Sin scroll horizontal en pantallas de 360 px de ancho. Las fórmulas largas pueden desplazarse dentro de su propio contenedor.
- Etiquetas accesibles en navegación, selector de asignatura, filtros y progreso.

---

## 7. Estado y progreso

- Guardar en `localStorage` con la clave existente `pau-analisis-v1`.
- Conservar: asignatura elegida, bloque, tema, vista, teoría leída, ejercicios acertados/fallados y filtros útiles.
- Exportar e importar progreso en JSON desde la pantalla Progreso.
- Reiniciar progreso solo tras confirmación.
- La APK y la web tienen almacenamientos separados; no prometas sincronización entre ambas.
- Si en el futuro cambia el formato, escribir migración desde `pau-analisis-v1` y test de migración.

---

## 8. Fase 1 — Proyecto web

Crear el proyecto Vite sin framework:

```powershell
npm create vite@latest . -- --template vanilla
npm install
```

Adaptar la plantilla:

- Mover la interfaz y lógica migradas a `src/`.
- Mover manifest, service worker e iconos a `public/`.
- `index.html` debe cargar `/src/main.js` como módulo.
- Registrar el service worker solo en web y solo en producción.
- No registrar service worker dentro de Capacitor para evitar versiones antiguas atrapadas en caché dentro de la APK.

Scripts mínimos en `package.json`:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "node --test tests/",
    "import:exams": "node tools/import-exams/import-exams.js",
    "validate:exams": "node tools/import-exams/validate-exams.js",
    "cap:sync": "npm run build && npx cap sync android",
    "android:open": "npx cap open android"
  }
}
```

Comprobaciones de la fase:

```powershell
npm test
npm run build
npm run preview
```

Criterio de salida: la web abre, cambia entre Matemáticas y Física, entra en todos los bloques y temas, muestra fórmulas y ejercicios, guarda progreso tras recargar y compila sin errores.

---

## 9. Fase 2 — PWA y web local

Mantener en `public/manifest.webmanifest`:

- `name`: `PAU Mates y Física`
- `short_name`: `PAU`
- `start_url`: `.`
- `scope`: `.`
- `display`: `standalone`
- `orientation`: `portrait`
- `lang`: `es`
- iconos PNG 192, PNG 512 y maskable 512

El service worker debe:

- Cachear la app para uso sin conexión tras la primera carga.
- Usar nombre de caché versionado.
- Borrar cachés antiguas al activarse.
- No cachear respuestas de error como si fueran la app.

Web local:

- `npm run dev` para desarrollar.
- `npm run build` para generar `dist/`.
- `npm run preview` para probar la compilación.
- No configurar Cloudflare Pages ni ningún otro hosting en esta fase.

---

## 10. Fase 3 — Android con Capacitor

Instalar Capacitor:

```powershell
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
npx cap init "PAU Mates y Física" es.mariotg.pau --web-dir=dist
npm run build
npx cap add android
npx cap sync android
```

Configuración esperada en `capacitor.config.ts`:

```ts
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'es.mariotg.pau',
  appName: 'PAU Mates y Física',
  webDir: 'dist',
  backgroundColor: '#f7f8f7'
};

export default config;
```

En Android:

- `versionName`: `0.9.0`
- `versionCode`: `9`
- Icono adaptativo con mitad verde `∑` y mitad violeta `λ`, usando el icono 512 como base.
- Splash sencillo, sin animaciones largas.
- Sin permisos especiales: no pedir cámara, ubicación, contactos, micrófono ni almacenamiento.
- La app debe abrir directamente en Inicio y funcionar sin conexión desde la primera apertura.
- Botón atrás de Android: volver a la vista anterior dentro de la app; solo salir si ya está en Inicio.

Cada vez que cambie la web:

```powershell
npm run cap:sync
```

---

## 11. Fase 4 — Generar la APK

Requisitos en el PC de Mario:

- Node.js LTS.
- Android Studio con Android SDK y un JDK compatible instalado desde el propio Android Studio.
- Variables `ANDROID_HOME`/`ANDROID_SDK_ROOT` o SDK detectado por Android Studio.

Primera entrega obligatoria: **APK debug instalable**.

Desde terminal, dentro de `android/`:

```powershell
.\gradlew.bat assembleDebug
```

Ruta esperada del resultado:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Copiarla además a la raíz del proyecto como:

```text
PAU-Mates-Fisica-v0.9.0-debug.apk
```

Comprobar antes de entregarla:

- Se instala en un Android real o emulador.
- Abre sin conexión.
- Matemáticas se ve verde y Física violeta.
- Se puede completar un ejercicio, marcarlo acertado/fallado y el progreso sigue ahí al cerrar y reabrir.
- No pide permisos innecesarios.
- El icono y el nombre `PAU` se ven bien en el launcher.

### APK/AAB release firmada, segunda entrega

Solo cuando la debug funcione:

```powershell
.\gradlew.bat bundleRelease
.\gradlew.bat assembleRelease
```

- Generar una keystore propia para Mario.
- **Nunca** subir la keystore ni sus contraseñas a Git.
- Guardar la keystore fuera del repositorio y decirle a Mario que haga copia de seguridad.
- Documentar alias y ubicación, pero no escribir contraseñas en README ni en el código.
- AAB para Google Play si algún día la quiere publicar; APK release firmada para instalación directa.

---

## 12. Fase 5 — Importador de exámenes reales PAU

Mario quiere meter los exámenes reales de los últimos años y que la app saque ejercicios de ahí. Esto es parte obligatoria del proyecto, no un extra opcional.

### 12.1 Entrada: carpeta de PDF oficiales

Crear esta estructura y dejarla preparada aunque al principio esté vacía:

```text
examenes-reales/
  README.md
  matematicas/
    2026-ordinaria-enunciado.pdf
    2026-extraordinaria-enunciado.pdf
    2025-ordinaria-enunciado.pdf
  fisica/
    2026-ordinaria-enunciado.pdf
    2025-ordinaria-enunciado.pdf
  soluciones/
    matematicas/
    fisica/
  borradores/
  validados/
  recortes/
```

- Fuente preferente: exámenes oficiales del Distrito Único Andaluz/Junta de Andalucía.
- Años objetivo iniciales: 2021–2026, ordinaria y extraordinaria, Matemáticas II y Física.
- Nombre obligatorio: `AAAA-ordinaria-enunciado.pdf` o `AAAA-extraordinaria-enunciado.pdf`.
- Las soluciones/criterios, si existen, van en `soluciones/<asignatura>/` con el mismo año y convocatoria.
- No descargar ni redistribuir exámenes desde sitios dudosos. Uso personal de estudio y fuente citada en cada ejercicio.

### 12.2 Script importador

Crear `tools/import-exams/` con un script Node ejecutable en Windows:

```powershell
npm run import:exams
npm run validate:exams
```

El importador debe:

1. Recorrer `examenes-reales/matematicas/` y `examenes-reales/fisica/`.
2. Detectar año, convocatoria y asignatura desde la ruta/nombre.
3. Extraer texto del PDF cuando exista capa de texto.
4. Si el PDF es escaneado o el texto extraído es pobre, marcarlo para OCR y no inventar el enunciado.
5. Trocear por ejercicios y apartados usando patrones como `Ejercicio 1`, `EJERCICIO 1`, `1.`, `a)`, `b)` y puntuaciones entre paréntesis.
6. Renderizar o recortar la zona de cada ejercicio como imagen PNG en `examenes-reales/recortes/` para poder comprobar fórmulas, matrices, gráficas y figuras contra el original.
7. Generar borradores JSON en `examenes-reales/borradores/`, uno por examen.
8. Calcular un hash del PDF y de cada enunciado para detectar duplicados y no reimportar lo mismo.
9. Generar un informe `examenes-reales/borradores/informe-importacion.md` con PDF procesados, ejercicios detectados, apartados, errores y elementos que necesitan revisión.
10. Nunca sobrescribir un ejercicio ya validado sin avisar y guardar copia/diferencia.

Dependencias permitidas si hacen falta: `pdfjs-dist` para texto/páginas y una herramienta OCR local solo si Mario la acepta. No usar servicios externos de pago ni subir los PDF a terceros.

### 12.3 Borrador frente a validado

Todo ejercicio importado nace así:

```json
{
  "needsReview": true,
  "reviewNotes": ["Comprobar fórmulas contra el recorte original"]
}
```

- Los borradores **no** aparecen en la app de producción.
- Solo pasan a `src/data/real-exams/` cuando `needsReview` es `false`.
- La validación debe comprobar enunciado, fórmulas, unidades, puntuación, bloque, tema, pista, solución y respuesta final contra el PDF/recorte.
- Si falta solución oficial, Copilot puede redactar una solución paso a paso, pero debe marcarla como `solutionSource: "elaborada"` y dejarla para revisión antes de validarla.
- Si un enunciado no se puede leer con seguridad, se queda en borrador. No rellenar huecos inventando datos.

### 12.4 Esquema obligatorio de ejercicio real

Cada ejercicio validado debe seguir este esquema:

```json
{
  "id": "mates-2025-ordinaria-e3",
  "subject": "matematicas",
  "block": "analisis",
  "topic": "integrales",
  "source": "PAU Andalucía 2025 ordinaria",
  "year": 2025,
  "session": "ordinaria",
  "exerciseNumber": 3,
  "part": null,
  "points": 2,
  "level": "Examen real",
  "statement": "Enunciado revisado en texto/MathML",
  "statementImage": "exam-crops/mates-2025-ordinaria-e3.png",
  "hint": "Pista breve sin resolverlo",
  "solutionSteps": ["Paso 1", "Paso 2"],
  "finalAnswer": "Respuesta final con unidades si aplica",
  "commonErrors": ["Error típico 1"],
  "estimatedMinutes": 18,
  "solutionSource": "oficial",
  "needsReview": false
}
```

IDs de bloque permitidos:

- Matemáticas: `analisis`, `algebra`, `geometria`, `probabilidad`.
- Física: `gravitatorio`, `electromagnetico`, `ondas`, `moderna`.

El campo `topic` debe usar los IDs de tema ya existentes en la app. Si un ejercicio mezcla dos temas, guardar el principal en `topic` y los secundarios en `secondaryTopics`.

### 12.5 Cómo los usa la app

Añadir los ejercicios reales validados al banco sin borrar los 87 ejercicios actuales. Deben poder usarse en tres modos:

1. **Por tema:** dentro de Ejercicios, filtro `Origen: Todos / App / Examen real`, además de asignatura, bloque, tema y nivel.
2. **Mezclados:** sesión con ejercicios de varios bloques sin mostrar el tema antes de intentarlo.
3. **Examen completo:** elegir año/convocatoria/asignatura, temporizador de 90 minutos, elección de ejercicios según el formato de ese año y corrección al final.

En la tarjeta del ejercicio real deben verse año, convocatoria y puntos. La solución no se muestra hasta que Mario la pide o termina el intento. El progreso de ejercicios reales se guarda con su ID igual que el resto.

### 12.6 Aceptación del importador

- Con la carpeta vacía, `npm run import:exams` termina sin error y genera informe indicando que no hay PDF.
- Con un PDF de prueba incluido como fixture, detecta ejercicios/apartados y genera borrador JSON e informe.
- Ningún ejercicio con `needsReview: true` aparece en la app.
- `npm run validate:exams` falla si hay IDs duplicados, bloque/tema inexistente, falta enunciado, falta solución en un validado o falta recorte cuando el enunciado contiene figura/gráfica.
- Al añadir un examen nuevo y reimportar, no se duplican ejercicios ya validados.

---

## 13. Tests mínimos

Crear tests automáticos que comprueben:

1. Existen 2 asignaturas: `matematicas` y `fisica`.
2. Existen 8 bloques: 4 de Matemáticas y 4 de Física.
3. Existen 27 temas y 87 ejercicios.
4. Cada ejercicio pertenece a un tema existente.
5. Cada tema tiene teoría, fórmulas, método, ejemplo, errores y mini-test.
6. No hay IDs duplicados de temas ni ejercicios.
7. Renderizan sin `undefined` Inicio, Teoría, Ejercicios, Repaso y Progreso en ambas asignaturas.
8. El progreso guardado con clave `pau-analisis-v1` se lee sin romperse.
9. `npm run build` termina sin errores.
10. La APK debug se genera y su ruta queda documentada.
11. El importador de exámenes funciona con carpeta vacía y con un PDF fixture.
12. Ningún ejercicio real con `needsReview: true` aparece en la app.
13. La validación de exámenes detecta IDs duplicados y bloque/tema inexistente.

Si un test falla, corregir la causa; no borrar el test ni bajar el número esperado de temas/ejercicios.

---

## 14. README que debe dejar Copilot

El `README.md` final debe explicar, en español y con comandos de PowerShell:

- Cómo instalar dependencias.
- Cómo arrancar la web en local.
- Cómo compilar la web.
- Cómo sincronizar Capacitor.
- Cómo abrir el proyecto en Android Studio.
- Cómo generar la APK debug.
- Cómo generar APK/AAB release firmada sin exponer la keystore.
- Dónde queda cada archivo generado.
- Cómo actualizar la app y subir `versionCode` en cada release.
- Dónde meter los PDF de exámenes reales, cómo nombrarlos, cómo ejecutar el importador y cómo validar un ejercicio antes de que aparezca en la app.

---

## 15. Definición de terminado

El trabajo está terminado solo cuando existan y estén comprobados:

- Proyecto web Vite compilando con `npm run build`.
- Web/PWA local compilada con manifest e iconos correctos, sin hosting configurado.
- Proyecto Android en `android/` con package ID `es.mariotg.pau`.
- `PAU-Mates-Fisica-v0.9.0-debug.apk` generada e instalable.
- Contenido intacto: 27 temas, 87 ejercicios, fórmulas MathML y guía de integrales.
- Diseño verde/violeta minimalista y accesible en móvil.
- Progreso local persistente en web y en APK.
- Tests pasando.
- Importador de exámenes reales funcionando, con borradores, recortes, informe y validación.
- README con instrucciones reproducibles.

Al entregar, Copilot debe resumir: qué creó, qué comandos ejecutó, qué tests pasaron, dónde está la APK y qué queda pendiente, si queda algo. No debe afirmar que la APK está generada si solo creó el proyecto Android.
