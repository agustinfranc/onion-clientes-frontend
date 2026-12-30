# onion-clientes-frontend — AI Agent Guide

Merchant administration web app (`clientes.onion.ar`) for managing commerces, categories, and products.

## Stack & Runtime Requirements

- **Node.js**: **Node 16 required** (`nvm use 16`). Newer Node versions (18+/20+/22+) break legacy Webpack 4 / Nuxt 2 builds.
- **Package Manager**: Yarn (`yarn.lock`)
- **Framework**: Nuxt `2.18.1` (`ssr: false`, `target: 'static'`, Vue 2 Options API)
- **UI**: Vuetify 2 (`@nuxtjs/vuetify`, dark theme enabled by default, `mdi` icons)
- **State & HTTP**: Vuex (`store/index.js`), `@nuxtjs/axios`
- **Validation & i18n**: `vuelidate` (`0.7.x`), `nuxt-i18n` (`es` default, `en`)

## Local Development Commands

```bash
nvm use 16

# Install dependencies
yarn

# Start dev server on http://localhost:3001 (port set in nuxt.config.js)
yarn dev

# Lint / autofix
yarn lint
yarn lintfix

# Static / production builds
yarn build
yarn generate
```

## Environment Variables

Configured in `.env` (loaded via `@nuxtjs/dotenv` and exposed in `nuxt.config.js` `env` and `publicRuntimeConfig`):
- `BASE_URL=http://localhost/` (Axios `baseURL`, falls back to `http://localhost:8000/`)
- `API_URL=http://localhost/api/`
- `NODE_ENV=development`

## Architecture

- **`pages/`**:
  - `login.vue` — Authenticates against `POST api/token` (`layouts/login.vue`).
  - `register/index.vue` & `register/commerce.vue` — User and commerce onboarding.
  - `index.vue` — Main merchant dashboard (commerce info, quick product overview).
  - `products/index.vue` & `products/_product/index.vue` — Product listing, creation, editing, and deletion.
- **`components/`**:
  - `Forms/CommerceForm.vue` & `Forms/ProductForm.vue` — Main CRUD forms (including image uploads and Vuelidate validation).
  - `Snackbar.vue`, `Footer.vue`, `Logo.vue`.
- **`layouts/default.vue`**: App shell and navigation; applies the `auth` middleware.
- **`middleware/auth.js`**: Validates the active token via `GET api/auth/me`, populates `user`, `commerces`, and selected `commerce` in Vuex, or redirects to `/login`.
- **`plugins/axios.js`**: Sets `Authorization: Bearer <token>` from `store.state.token` and redirects on `400` / `401` responses (locale-aware redirect to `/login` or `/{locale}/login`).
- **`store/index.js`**: Root Vuex store holding `user`, `token`, `commerce`, `commerces`, and `snackbar`, plus `logout` action (`POST api/auth/logout`).
- **`mixins/commerce-watcher.js`**: Shared mixin for reacting to active commerce changes.

## Conventions & Gotchas

- **Vue 2 / Options API**: Keep components compatible with Vue 2 and Nuxt 2 (no `<script setup>` or Vue 3 APIs).
- **Formatting & Linting**: Prettier is enforced via ESLint (`semi: false`, `singleQuote: true` in `.prettierrc`). Run `yarn lint` after edits; `precommit` runs lint checks.
- **Translations**: All `en` and `es` i18n strings are defined inline inside `nuxt.config.js` under `i18n.vueI18n.messages`. Update both locales when adding UI copy.
- **API Paths**: Axios `baseURL` is `BASE_URL` (e.g. `http://localhost/`), so requests use paths prefixed with `api/` (e.g. `api/auth/me`, `api/auth/logout`).
- **Production Deployment**: Hosted as a static build (`yarn generate`) on the UpCloud VPS (`/var/www/clientes.onion.ar`) without PM2 to conserve memory on the 1 GB RAM instance — keep `ssr: false` and `target: 'static'` working cleanly.
