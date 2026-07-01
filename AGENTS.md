# admin

<<< PENDIENTE >>> Descripción del proyecto en una línea.

> Las reglas personales viven en `~/.claude/CLAUDE.md` (Claude Code) y en las
> User Rules de Cursor. Este archivo solo contiene lo **específico de este repo**
> más el perfil aplicado: **work-vue**.

## Stack

- Stack detectado: node
- <<< PENDIENTE >>> versiones exactas (lenguaje, framework, BD)

## Estructura

- <<< PENDIENTE >>> describir módulos / carpetas principales

## Comandos

- Build: `npm run build`
- Tests: `npm test`
- Run local: `npm run dev`
- <<< PENDIENTE >>> otros comandos críticos (migraciones, scripts, etc.)

## Decisiones de arquitectura / didácticas

<<< PENDIENTE >>> Las decisiones no obvias propias de este proyecto.

## Glosario del dominio

<<< PENDIENTE >>>
- **Término1**: qué significa
- **Término2**: qué significa

---

## Perfil: work-vue (trabajo, Vue.js)

> Este perfil cubre dos escenarios posibles. Si no es obvio cuál aplica al proyecto,
> pregunta antes de asumir:
> - **SPA standalone**: Vue independiente que consume una API REST (Vite, Vue Router, Pinia).
> - **Inertia.js sobre Laravel**: Vue como capa de vistas de una app Laravel, sin API REST propia
>   ni Vue Router (el routing lo maneja Laravel). Ver también [[work-laravel]] si el backend es Laravel.

### Estilo del componente

- **Seguir lo que ya exista en el repo primero**: si el proyecto usa Options API o Vue 2, no migrar a Composition API "de paso". Si es proyecto nuevo o no hay convención establecida, preferir Vue 3 + Composition API con `<script setup>`.
- TypeScript si el proyecto lo tiene configurado: props y emits tipados explícitamente (`defineProps<...>()`, `defineEmits<...>()`), evitar `any`.
- Un componente, una responsabilidad. Extraer a componente hijo o composable antes que un `.vue` de cientos de líneas.
- Nombres de componentes en `PascalCase` (archivo y uso en template), multi-palabra siempre (evita colisión con tags HTML nativos).

### Composition API (cuando aplique)

- Composables (`useX.ts`) para lógica reutilizable con estado — no copiar/pegar la misma lógica entre componentes.
- `ref`/`reactive` según corresponda: `ref` para valores primitivos, `reactive` para objetos que se usan como unidad.
- `computed` para derivar estado, nunca recalcular en el template ni duplicar con un `watch` + variable manual.
- `watch`/`watchEffect` con cuidado: limpiar side-effects (`onCleanup` o retorno de limpieza) para evitar leaks al desmontar.

### Estado global

- **Pinia** como store, no Vuex en proyectos nuevos.
- Stores organizados por dominio (`useAuthStore`, `useCartStore`), no un store monolítico.
- Acciones async en el store manejan su propio loading/error state — no dejarlo a cada componente que lo consume.
- No poner en el store estado que es puramente local de un componente.

### SPA standalone (Vite + Vue Router)

- Rutas con lazy loading (`() => import('./views/X.vue')`) salvo vistas críticas del bundle inicial.
- Guards de navegación para auth (`beforeEnter`/`beforeEach`), no chequeos de sesión dispersos en cada componente.
- Llamadas HTTP centralizadas en una capa de servicios/API client (Axios/fetch configurado con baseURL e interceptores), no `fetch` suelto en cada componente.
- Variables de entorno vía `import.meta.env.VITE_*`, nunca hardcodear URLs de API.

### Inertia.js sobre Laravel

- Las páginas (`resources/js/Pages/*.vue`) reciben props desde el controller Laravel — no volver a pedir por API lo que ya llegó por props.
- Formularios con `useForm()` de Inertia (maneja errores de validación del backend automáticamente) en vez de manejar `fetch`/`axios` manual para POST/PUT.
- Navegación con `<Link>`/`router.visit()` de Inertia, no `<a href>` plano ni Vue Router (no coexisten).
- Validación de errores del backend: leer `errors` que inyecta Inertia, no revalidar toda la lógica en el frontend.

### Templates y estilos

- `v-for` siempre con `:key` único y estable (no el índice si el array puede reordenarse/filtrarse).
- Evitar lógica compleja en el template — mover a `computed` o método.
- Scoped styles (`<style scoped>`) por default; estilos globales solo en un archivo central justificado.
- Accesibilidad básica: `alt`, `aria-label`, `<label for>` en formularios — no es exclusivo de docencia, aplica en producción también.

### Tests

- Vitest + Vue Test Utils (o el que ya esté configurado en el repo).
- Testear comportamiento observable (qué renderiza, qué emite) más que detalles internos de implementación.
- Componentes con lógica no trivial: al menos 1 test de render + 1 de interacción (click, submit, etc.).
- Mockear la capa de API/servicios, no el componente bajo test.

### Seguridad

- Nunca usar `v-html` con contenido que venga de usuario sin sanitizar — riesgo de XSS.
- No guardar tokens sensibles en `localStorage` si el proyecto tiene alternativa más segura (cookies httpOnly) ya establecida — seguir lo que el backend espera.
- Validar en frontend es UX, no seguridad: la validación real vive en el backend (ver [[work-laravel]]).

### <<< PENDIENTE >>> Específico de Beesion / cliente

- Librería de componentes UI corporativa, si existe (design system interno).
- Convención de estructura de carpetas (`views/`, `components/`, `composables/`) si el equipo tiene una fija.
- Linter/formateador oficial (ESLint config, Prettier) y reglas particulares.
