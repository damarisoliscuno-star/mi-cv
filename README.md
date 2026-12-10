# Mi CV — App móvil de registro de Curriculum Vitae (Firebase Realtime Database)

App Android (HTML/JS + Capacitor) para registrar, buscar, editar, ver, compartir y eliminar currículums.
Los datos se guardan en tiempo real en **Firebase Realtime Database**.
Si aún no pegas tu configuración Firebase, funciona en **modo local** (se ve la etiqueta amarilla arriba).

## PASO 1 — Crear la base de datos Firebase (5 min)
1. Entra a https://console.firebase.google.com → **Agregar proyecto** (ej. `mi-cv`). Desactiva Analytics.
2. **Compilación → Realtime Database → Crear base de datos** → ubicación cualquiera → **modo de prueba**.
3. En la pestaña **Reglas** pega el contenido de `REGLAS_FIREBASE.json` → **Publicar**.
4. **Configuración del proyecto (⚙) → General → Tus apps → icono Web `</>`** → registra la app → copia el objeto `firebaseConfig`.
5. Abre `src/firebase-config.js` y reemplaza los valores `PEGA_AQUI` (incluye `databaseURL`).

## PASO 2 — Generar el APK (sin instalar nada)
1. Crea una cuenta gratis en https://github.com y un repositorio nuevo (ej. `mi-cv`).
2. Sube TODO el contenido de esta carpeta (botón *Add file → Upload files*; incluye la carpeta oculta `.github`).
3. Ve a la pestaña **Actions** → se ejecuta *Compilar APK* (3-6 min). Si no inicia: *Compilar APK → Run workflow*.
4. Al terminar (check verde), abre la ejecución y descarga **MiCV-apk** (Artifacts) → descomprime → `app-debug.apk`.

## PASO 3 — Instalar en el celular
1. Pasa `app-debug.apk` al celular (WhatsApp, Drive, cable USB).
2. Ábrelo → permite "Instalar apps desconocidas" → Instalar.
3. Registra un CV y muestra en la consola Firebase (Realtime Database → Datos) cómo aparece en `curriculums`.

## Alternativa: Android Studio
`npm install` → `npm run sync` → `npx cap open android` → *Build → Build APK(s)*.

## Estructura
- `src/` código fuente (index.html, styles.css, app.js, db.js, firebase-config.js)
- `www/` salida compilada · `android/` proyecto Android · `.github/workflows/build-apk.yml` compilación automática
