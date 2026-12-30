# PAU Mates y Física

Aplicación local para preparar Matemáticas II y Física de la PAU. El mismo código alimenta la web/PWA, Android y la aplicación de escritorio Windows. El contenido existente es la referencia: la copia original `fuente-v0.9/` no estaba disponible para compararla.

El botón de tema del encabezado permite alternar entre modo claro y oscuro. De forma inicial, la aplicación sigue el tema del sistema; una elección manual se guarda localmente en el dispositivo.

## Requisitos

- Node.js **24 o superior** y npm.
- Para escritorio Windows: Rust con rustup, herramientas de compilación C++ de Microsoft con el SDK de Windows y WebView2.
- Para Android: Android Studio, Android SDK, un emulador o dispositivo Android y JDK 21.

Abre PowerShell en la carpeta raíz del proyecto para ejecutar los comandos siguientes.

## Iniciar la web

Instala las dependencias (necesario después de limpiar el proyecto o al descargarlo por primera vez):

```powershell
npm ci
```

Inicia el servidor de desarrollo:

```powershell
npm run dev
```

Abre la dirección local que muestra Vite, normalmente `http://localhost:5173`.

Para ejecutar las pruebas y generar/ver la compilación web:

```powershell
npm test
npm run build
npm run preview
```

La web compilada se genera en `dist/`. El service worker de la PWA se activa en la compilación de producción; no se registra durante el servidor de desarrollo.

## Aplicación de escritorio Windows

La app de escritorio usa Tauri 2, igual que WorkPanel, y abre maximizada con navegación lateral. Instala los requisitos de escritorio indicados arriba y las dependencias del proyecto con `npm ci`.

Para desarrollo:

```powershell
npm run desktop:dev
```

Para compilar el ejecutable que puede abrir WorkPanel:

```powershell
npm run desktop:build
```

El ejecutable queda en `src-tauri\target\release\apruebalapau.exe`. Para generar también los instaladores configurados:

```powershell
npm run desktop:bundle
```

Los instaladores se generan en `src-tauri\target\release\bundle`. Desde WorkPanel, ApruebaLaPAU se detecta automáticamente como proyecto vecino; compílala primero para poder abrirla desde su tarjeta o menú.
El progreso de escritorio queda aislado del navegador y Android. Usa **Exportar progreso** e **Importar progreso** para transferirlo; en escritorio se abre el diálogo nativo para elegir el archivo.

### Cargar exámenes desde escritorio

En **Cargar exámenes**, selecciona un PDF, indica la asignatura, el año, la convocatoria y su fuente, y pulsa **Seleccionar y procesar examen**. La aplicación detecta los encabezados y prepara una captura de cada ejercicio. Revisa cada recorte frente a la página original, selecciona su tema y confirma que está completo para añadirlo a la práctica. La solución es opcional; no tienes que transcribir el enunciado. Si editas uno ya revisado, deja de estar disponible hasta que vuelvas a validarlo, sin borrar su progreso.

Para localizar ejercicios, escritorio usa el reconocimiento de texto de Windows sin enviar archivos a terceros. Requiere que esté instalado un idioma de OCR compatible en Windows. Las capturas conservan las fórmulas originales, pero la detección puede omitir ejercicios o recortarlos mal; compruébalos frente al PDF. Si no se detecta alguno, usa **Crear ejercicio manual** para transcribirlo. En un examen ya importado puedes pulsar **Volver a detectar ejercicios**: las capturas se asignan a los borradores vacíos correspondientes y se conservan las revisiones y los borradores editados. Usa **Eliminar borradores vacíos** para retirarlos juntos, previa confirmación; no elimina ejercicios con capturas, datos o progreso.

Los PDF se guardan en la carpeta de datos locales de la aplicación, en `exam-pdfs`, y los borradores y revisiones en el almacenamiento local de escritorio. No se sincronizan con Android o el navegador; exportar progreso no incluye esta biblioteca. Los exámenes completos siguen requiriendo formatos revisados como se indica más abajo. El importador por comandos descrito en la siguiente sección no realiza OCR.

Para borrar un examen, selecciónalo en **Mis exámenes** y pulsa **Eliminar examen**. Tras confirmar, se eliminan el PDF local, sus ejercicios y el progreso asociado, sin afectar a los demás exámenes.

Para dejar una copia ejecutable en la raíz del proyecto:

```powershell
Copy-Item ".\src-tauri\target\release\apruebalapau.exe" ".\ApruebaLaPAU.exe" -Force
```

## Iniciar en Android

1. Instala y abre Android Studio. En **Settings > Build, Execution, Deployment > Build Tools > Gradle**, selecciona un JDK 21 como **Gradle JDK**. Si el JDK incluido con Android Studio no es la versión 21, instala JDK 21 y selecciónalo.
2. Conecta un móvil con depuración USB activada o crea/inicia un emulador desde **Device Manager**.
3. Desde PowerShell, sincroniza el contenido web y abre el proyecto Android:

```powershell
npm run cap:sync
npm run android:open
```

En Android Studio, espera a que termine la sincronización de Gradle y pulsa **Run** para instalar e iniciar la app en el dispositivo seleccionado.

### Generar la APK debug

Desde la raíz del proyecto:

```powershell
npm run android:debug
```

Este comando compila la web, sincroniza Capacitor y genera:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Para actualizar las copias cómodas de la raíz del proyecto:

```powershell
Copy-Item ".\android\app\build\outputs\apk\debug\app-debug.apk" ".\PAU-Mates-Fisica-v0.9.0-debug.apk" -Force
Copy-Item ".\android\app\build\outputs\apk\debug\app-debug.apk" ".\ApruebaLaPAU.apk" -Force
```

La APK Android lleva los archivos web dentro del paquete y puede abrirse sin conexión. El progreso se guarda localmente y no se sincroniza entre el navegador y Android.
En Android, **Exportar progreso** abre el menú del sistema para compartir o guardar una copia JSON; en la web se descarga el archivo directamente.

### Release firmada

No hay ninguna clave ni configuración de firma de release incluida. Para generar una APK o AAB firmada, abre el proyecto en Android Studio y usa **Build > Generate Signed Bundle / APK**. Crea y guarda la keystore fuera del proyecto, no la subas a Git ni escribas sus contraseñas en archivos del proyecto, y conserva una copia de seguridad. Antes de cada nueva versión incrementa `versionCode` y ajusta `versionName` en `android\app\build.gradle`. El asistente de Android Studio indicará dónde guardar la APK o el AAB firmado.

## Exámenes reales

1. Guarda los PDF oficiales de enunciados en `examenes-reales\matematicas\` o `examenes-reales\fisica\`, por ejemplo `2025-ordinaria-enunciado.pdf`. Las soluciones oficiales pueden ir en `examenes-reales\soluciones\<asignatura>\`.
2. Ejecuta `npm run import:exams`. Se crean borradores JSON, imágenes PNG de las páginas originales y un informe en `examenes-reales\borradores\`. Los documentos sin suficiente texto se señalan para OCR; el importador no realiza OCR ni sube PDF a terceros.
3. Revisa cada enunciado y fórmula frente a su PDF y página PNG. El reconocimiento automático de ejercicios y apartados puede fallar, especialmente entre páginas. Completa la fuente, asignatura, bloque, tema, puntuación, pista, solución, respuesta final, errores y tiempo. Marca `needsReview: false` solo cuando lo hayas comprobado y guarda **el array de ejercicios** revisados en un JSON dentro de `examenes-reales\validados\`. No copies el objeto completo del borrador.
4. Ejecuta `npm run validate:exams`. El comando rechaza datos incompletos, duplicados o clasificaciones inválidas y publica únicamente los ejercicios validados. Si ya había ejercicios publicados y cambian, guarda una copia anterior en `validados\`. Nunca reemplaza los borradores existentes.
5. Para habilitar un examen completo, crea y revisa también `examenes-reales\validados\formatos.json`, como se explica en [examenes-reales/README.md](examenes-reales/README.md). Debe reflejar las opciones reales de la convocatoria: no se incluyen reglas oficiales inventadas. Tras validar, recompila la web o ejecuta `npm run android:debug` para incorporarlos a la APK.

En **Ejercicios** se puede elegir origen y práctica por tema o mezclada. El examen completo requiere ejercicios y formato validados; dura 90 minutos y muestra la corrección al finalizar. Sin PDF ni datos revisados, el catálogo real permanece vacío.

## Tras modificar la aplicación

- Cambios web: `npm run dev` para probarlos; `npm run build` para generar la web final.
- Tras cada cambio funcional de la aplicación compartida, ejecuta `npm run desktop:build` y actualiza también `ApruebaLaPAU.exe` con el comando de copia anterior. Así tanto WorkPanel como el ejecutable de la raíz incorporan el cambio.
- Cambios que deban aparecer en Android: ejecuta `npm run android:debug`. El script vuelve a compilar y sincronizar la web antes de crear la APK.
- `npm test` ejecuta las pruebas automatizadas.

La APK debug no es una versión de publicación firmada. No se configura hosting ni se necesita publicar la web para usar la aplicación Android.
