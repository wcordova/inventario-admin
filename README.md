# vue

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=johnsoncodehk.volar) (and disable Vetur).

## Type Support for `.vue` Imports in TS

Since TypeScript cannot handle type information for `.vue` imports, they are shimmed to be a generic Vue component type by default. In most cases this is fine if you don't really care about component prop types outside of templates.

However, if you wish to get actual prop types in `.vue` imports (for example to get props validation when using manual `h(...)` calls), you can run `Volar: Switch TS Plugin on/off` from VS Code command palette.

## Customize configuration

See [Vite Configuration Reference](https://vitejs.dev/config/).

## Project Setup

```sh
npm install
pnpm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
pnpm dev
```

El modo normal **no cambia** el multi-tenant local: el tenant se toma del hostname
(`http://demo.localhost:5173` → tenant `demo`) y la API sigue en
`http://{tenant}.{VITE_API_BASE}` (p. ej. `http://demo.localhost:8000/api`).

### Compartir con cloudflared (tenant `demo`)

Solo el perfil **share** fuerza tenant `demo` y el proxy de API. No afecta a
`npm run dev`.

```sh
# 1. API local en :8000
# 2. Front en modo share
npm run dev:share

# 3. Túnel (otra terminal)
cloudflared tunnel --url http://127.0.0.1:5173
```

Comparte la URL `https://….trycloudflare.com` que imprime cloudflared.

| | `npm run dev` (normal) | `npm run dev:share` |
| --- | --- | --- |
| Tenant | Hostname (`demo.localhost` → `demo`) | Forzado `VITE_TENANT=demo` |
| API | `http://{tenant}.{VITE_API_BASE}` | Mismo origen `/api` (proxy Vite → `:8000` con `Host: demo.localhost`) |
| Uso | Desarrollo local multi-tenant | Enlace público temporal con tenant `demo` |

Variables que activa `dev:share`:

- `VITE_TENANT=demo` — fija el tenant
- `VITE_API_PROXY=true` — usa `/api` vía proxy de Vite (un solo túnel sirve front + API)

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

