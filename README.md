# Nuestros Gastos

Aplicación web progresiva (PWA) privada para gestionar los gastos compartidos de una pareja. Diseñada con prioridad móvil (estilo financiero moderno tipo Revolut / Monzo / Tricount), sincronización en tiempo real mediante **Firebase** y publicación gratuita mediante **GitHub Pages**.

---

## Características principales

- **Acceso privado exclusivo para 2 cuentas Gmail**: lista blanca en frontend (`src/config/coupleConfig.ts` + `.env`) y validación estricta en backend mediante **Firestore Security Rules** vinculadas a UIDs y correos verificados.
- **Resumen instantáneo**: balance acumulado entre ambos, total del mes actual, aportación y cuota de cada uno, y actividad reciente.
- **Gastos compartidos (50/50 o reparto personalizable)** y **pagos directos entre personas** (que ajustan el balance sin contaminar las estadísticas de consumo).
- **Liquidaciones totales y parciales**: salda cuentas conservando todo el histórico sin duplicar movimientos.
- **Historial mensual**: navegación por meses sin perder ni reiniciar saldos anteriores, búsqueda por texto y filtros por persona, categoría y tipo.
- **Estadísticas y gráficos reales (Recharts)**: evolución mensual, comparación entre usuarios, media mensual y distribución por categorías en múltiples periodos.
- **Categorías predeterminadas y personalizadas**: 13 categorías iniciales con icono y color propios, más creación/edición/eliminación desde Perfil.
- **PWA instalable en Android e iPhone**: `manifest.webmanifest`, iconos adaptables y Service Worker que solo cachea el cascarón estático (nunca datos privados de Firestore).
- **Modo claro y modo oscuro**.

---

## Estructura del proyecto

```text
├── .github/workflows/deploy.yml   # Despliegue automático en GitHub Pages
├── public/
│   ├── icons/                     # Iconos PWA (192, 512, maskable, Apple Touch)
│   ├── manifest.webmanifest       # Manifiesto PWA
│   └── sw.js                      # Service Worker (solo estáticos, sin datos privados)
├── src/
│   ├── components/                # Layout, formularios, modales, tarjetas, iconos
│   ├── config/coupleConfig.ts     # Lista blanca de los 2 Gmail autorizados y coupleId
│   ├── constants/categories.ts    # 13 categorías iniciales + opciones personalizadas
│   ├── context/                   # AuthContext, DataContext, ThemeContext, ToastContext
│   ├── hooks/                     # Detección de estado online/offline
│   ├── lib/firebase.ts            # Inicialización Firebase Auth + Firestore (memoryLocalCache)
│   ├── pages/                     # Inicio, Movimientos, Estadísticas, Perfil, Login
│   ├── services/                  # Operaciones y listeners en tiempo real de Firestore
│   ├── test/                      # Pruebas unitarias, de seguridad y de interfaz
│   ├── types/                     # Modelos de dominio en TypeScript
│   └── utils/                     # Formateo español, céntimos enteros, balances, estadísticas
├── firestore.rules                # Reglas de seguridad estrictas por UID y Gmail
├── firestore.indexes.json         # Índices compuestos necesarios en Firestore
├── firebase.json                  # Configuración de Firebase CLI
├── .env.example                   # Plantilla de variables de entorno
├── vite.config.ts                 # Configuración Vite + base dinámica para GitHub Pages
└── package.json
```

---

## Guía paso a paso de configuración y despliegue

### 1. Crear el proyecto Firebase

1. Entra en [Firebase Console](https://console.firebase.google.com/) y pulsa **Añadir proyecto**.
2. Ponle un nombre (por ejemplo, `nuestros-gastos`) y crea el proyecto (puedes desactivar Google Analytics si no lo necesitas).
3. En la pantalla principal del proyecto, pulsa el icono web **`</>`** para registrar una app web:
   - Nombre: `Nuestros Gastos`
   - Copia los valores de `firebaseConfig` (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).

### 2. Activar Google Authentication

1. En el menú lateral de Firebase Console ve a **Build → Authentication** y pulsa **Comenzar**.
2. En la pestaña **Sign-in method**, activa el proveedor **Google**, selecciona el correo de soporte del proyecto y guarda.
3. En la pestaña **Settings → Authorized domains**, añade tu dominio de GitHub Pages cuando lo tengas (por ejemplo: `tu-usuario.github.io`), además de `localhost` que ya viene por defecto.

### 3. Configurar Cloud Firestore e índices

1. Ve a **Build → Firestore Database** y pulsa **Crear base de datos**.
2. Elige la ubicación más cercana (por ejemplo, `eur3 (europe-west)`) y empieza en **modo producción**.
3. Crea los índices compuestos necesarios (los mismos que figuran en `firestore.indexes.json`):
   - Colección `expenses`: `coupleId` (Ascendente) + `date` (Descendente)
   - Colección `settlements`: `coupleId` (Ascendente) + `date` (Descendente)
   - Colección `categories`: `coupleId` (Ascendente) + `order` (Ascendente)
   *(Si prefieres hacerlo automático, puedes desplegar `firestore.indexes.json` con `firebase deploy --only firestore:indexes`).*

### 4. Autorizar las dos cuentas Gmail y obtener sus UID

1. **En el frontend**:
   Copia `.env.example` como `.env` y rellena:
   - `VITE_ALLOWED_EMAIL_1`: correo Gmail de la primera persona.
   - `VITE_ALLOWED_EMAIL_2`: correo Gmail de la segunda persona.
   - Todas las variables `VITE_FIREBASE_*` obtenidas en el paso 1.
2. **Obtener los dos UID de Firebase Authentication**:
   - Ejecuta la aplicación en local (`npm run dev`) o tras desplegarla, e iniciad sesión **una vez cada uno** con vuestra cuenta Gmail autorizada.
   - Al entrar la primera vez antes de actualizar las reglas, la propia pantalla de la app os mostrará **vuestro UID** con un botón para copiarlo (también podéis ver ambos UID en **Firebase Console → Authentication → Users**).
3. **Configurar `firestore.rules`**:
   Abre el archivo `firestore.rules` y sustituye los marcadores en `authorizedUids()` y `authorizedEmails()` con vuestros dos UID reales y vuestros dos correos Gmail reales:
   ```text
   function authorizedUids() {
     return [
       'UID_REAL_USUARIO_1',
       'UID_REAL_USUARIO_2'
     ];
   }

   function authorizedEmails() {
     return [
       'primer.usuario@gmail.com',
       'segundo.usuario@gmail.com'
     ];
   }
   ```
4. **Publicar las reglas**:
   - Copia el contenido de `firestore.rules` en **Firebase Console → Firestore Database → Reglas** y pulsa **Publicar**, **o bien** ejecuta:
     ```bash
     npm install -g firebase-tools
     firebase login
     firebase use <TU_PROJECT_ID>
     firebase deploy --only firestore
     ```

### 5. Instalar dependencias y ejecutar en local

```bash
npm install
cp .env.example .env   # En Windows PowerShell: Copy-Item .env.example .env
# Rellena .env con tus valores reales
npm run dev
```

Para ejecutar las pruebas y comprobación de tipos:

```bash
npm run typecheck
npm test
npm run build
```

### 6. Crear el repositorio en GitHub y configurar secretos

1. Crea un repositorio nuevo en GitHub (por ejemplo, `nuestros-gastos`). Puede ser público o privado (las GitHub Pages en cuentas gratuitas requieren repositorio público, y tus datos siguen protegidos en Firebase por autenticación y Firestore Rules; además **nunca** subas el archivo `.env`).
2. En tu repositorio de GitHub ve a **Settings → Secrets and variables → Actions → Repository secrets** y crea los secretos:
   - `VITE_ALLOWED_EMAIL_1`
   - `VITE_ALLOWED_EMAIL_2`
   - `VITE_COUPLE_ID` (valor `main`)
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`

### 7. Activar GitHub Pages y GitHub Actions

1. En tu repositorio ve a **Settings → Pages**.
2. En **Build and deployment → Source**, selecciona **GitHub Actions**.
3. Sube el código a la rama `main`:
   ```bash
   git init
   git add .
   git commit -m "Versión inicial de Nuestros Gastos"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/nuestros-gastos.git
   git push -u origin main
   ```
4. El workflow `.github/workflows/deploy.yml` se ejecutará automáticamente:
   - Instalará dependencias (`npm ci`)
   - Comprobará tipos y ejecutará los tests (`npm run typecheck && npm test`)
   - Calculará automáticamente `VITE_BASE_PATH=/nuestros-gastos/` (o `/` si el repo es `TU_USUARIO.github.io`)
   - Construirá `dist/` y publicará la aplicación en:
     `https://TU_USUARIO.github.io/nuestros-gastos/`
5. Recuerda añadir `TU_USUARIO.github.io` en **Firebase Console → Authentication → Settings → Authorized domains**.

---

## Instalación en móviles como PWA

### En Android (Chrome)
1. Abre la URL `https://TU_USUARIO.github.io/nuestros-gastos/` en **Google Chrome**.
2. Pulsa el menú de los tres puntos (**⋮**) arriba a la derecha.
3. Selecciona **Añadir a pantalla de inicio** o **Instalar aplicación**.
4. Confirma y la app aparecerá con su icono en tu escritorio móvil en pantalla completa.

### En iPhone / iPad (Safari)
1. Abre la URL `https://TU_USUARIO.github.io/nuestros-gastos/` en **Safari** (importante usar Safari en iOS).
2. Pulsa el botón **Compartir** (cuadrado con flecha hacia arriba en la barra inferior).
3. Desliza y pulsa **Añadir a pantalla de inicio**.
4. Pulsa **Añadir**. Podrás abrirla directamente desde la pantalla de inicio como una app nativa.
