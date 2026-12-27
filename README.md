# PAU Mates y Física

Aplicación local para preparar Matemáticas II y Física de la PAU. El mismo código alimenta la web/PWA, Android y la aplicación de escritorio Windows. El material educativo original está en `fuente-v0.9/` y se conserva sin editar.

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

## Tras modificar la aplicación

- Cambios web: `npm run dev` para probarlos; `npm run build` para generar la web final.
- Cambios para escritorio: `npm run desktop:dev` para probarlos; `npm run desktop:build` para actualizar el ejecutable usado por WorkPanel.
- Cambios que deban aparecer en Android: ejecuta `npm run android:debug`. El script vuelve a compilar y sincronizar la web antes de crear la APK.
- `npm test` ejecuta las pruebas automatizadas.

La APK debug no es una versión de publicación firmada. No se configura hosting ni se necesita publicar la web para usar la aplicación Android.
