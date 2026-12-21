# resslab-hub frontend

Vue 3 single page app: Vuetify 3 for the components, Vite 6 for the build,
TypeScript 5.9 in strict mode, Pinia for the stores, vue-router, vue-i18n
(English and French), ECharts for the charts, Vitest 4 for the tests.
Package manager is pnpm (`npm install -g pnpm`).

## IDE

VS Code with the "Vue (Official)" extension (the old Volar and TypeScript Vue
Plugin pair is folded into it). `.vscode/` at the repo root has the launch
configurations.

## Scripts

Run them from `frontend/`, or through the root `Makefile` (`make help`).

| Command                  | What it does                                                                                                                                                                                        |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`           | dependencies (`make install` at the root does it too)                                                                                                                                               |
| `pnpm run dev`           | Vite dev server on http://127.0.0.1:5173 (`FRONTEND_PORT` in a worktree). It proxies `/api` to the backend, open the app here and not on the backend port, or the session cookie is not first-party |
| `pnpm run build`         | type-check + production build, in parallel                                                                                                                                                          |
| `pnpm run type-check`    | `vue-tsc`, no emit                                                                                                                                                                                  |
| `pnpm run lint`          | ESLint (Vue 3 + TS rules) with auto-fix. Its cache is in `node_modules/.cache/eslint/`                                                                                                              |
| `pnpm run format`        | oxfmt on the whole `frontend/` folder (minus the `ignorePatterns` of `.oxfmtrc.json`), README included                                                                                              |
| `pnpm run format:check`  | same, read-only. CI runs it, so run it before pushing                                                                                                                                               |
| `pnpm run test:unit`     | Vitest in watch mode. One run: `pnpm run test:unit run` (what `make test` does)                                                                                                                     |
| `pnpm run test:coverage` | Vitest with coverage, report in `coverage/`                                                                                                                                                         |
| `pnpm run api`           | regenerate `src/backend/` from `../openapi.json` (use `make api` at the root, it regenerates the spec first)                                                                                        |
| `pnpm run kpi:snapshot`  | refresh `src/assets/kpi-snapshot.json`, the home page numbers shown before the live fetch (hits production by default)                                                                              |

The spec files share one environment (`isolate: false`), it is twice as fast.
`vitest.setup.ts` cleans the modules, the storage, the page and the `vi.stubGlobal`
stubs before each file. To fake a browser API, use `vi.stubGlobal`, not
`window.x = ...`, or the next file gets the fake one. If a spec fails only in the
full run, try random orders: `pnpm run test:unit run --sequence.shuffle.files`.

Node 24 is the safe choice for the tests: Node 26 with the current jsdom kills
the specs that import i18n.

## Layout of `src/`

| Folder         | Content                                                                                                                                                                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `views/`       | the pages that are not a database: home, about, login, account, contribute, curation queue and review. The database routes point at `components/{type}/` directly (`{Type}Dashboard.vue`, `{Type}Model.vue`, `{Type}Fragility.vue` where it exists) |
| `components/`  | by domain (`braces/`, `columns/`, ..., `contribute/`, `curation/`, `map/`, `home/`, `layout/`) and `commons/` for what every dashboard shares (shell, filter rail, charts, sliders, the detail drawer)                                              |
| `composables/` | the dashboard engine: dataset cache, crossfilter bus, auto filters, virtual rows, ECharts binding. See [docs/src/dashboard-architecture.md](../docs/src/dashboard-architecture.md)                                                                  |
| `stores/`      | Pinia: auth, contribution, curation, counts, dictionary, notification, unit                                                                                                                                                                         |
| `utils/`       | pure functions: query engine, aggregates, field groups, category colours, submission archive, validation reports                                                                                                                                    |
| `locales/`     | `en.json` and `fr.json`. Every key exists in both, French keeps its accents                                                                                                                                                                         |
| `backend/`     | the generated API client. Never edit by hand, run `make api`                                                                                                                                                                                        |
| `assets/`      | styles (EPFL tokens, Suisse font faces, `app.css`, all pulled by `styles/index.css` - see [design-system.md](../docs/src/design-system.md)), the section CSVs used by the component selectors, the KPI snapshot                                     |
| `plugins/`     | axios, i18n, vuetify, the ECharts theme, gtag                                                                                                                                                                                                       |

## Environment files

- `.env.development`: `VITE_APP_BACKEND_URL=/api` (keep it relative, see above)
  and `VITE_SEM_CDN_BASE_URL=/sem` for the local SEM images (symlink
  `public/sem`, see [docs/src/sem-images.md](../docs/src/sem-images.md)).
- `.env.production`: the real CDN base URL.
- `.env.development.local` (gitignored): per-checkout overrides. Worktrees
  get theirs from `scripts/wt-setup.sh`.

## Adding a database tab

[docs/src/adding-a-new-tab.md](../docs/src/adding-a-new-tab.md), end to end.

## Video optimization

The home page video is `public/video/steel-mrf-front-page.mp4`.

```bash
# Crop video if necessary
ffmpeg -i input.mp4 -filter:v "crop=1620:1080:150:0" -y cropped.mp4

# Optimize video
ffmpeg -y -i cropped.mp4 -c:v libx264 -b:v 2500k -profile:v high -pix_fmt yuv420p -color_primaries 1 -color_trc 1 -colorspace 1 -movflags +faststart -an output.mp4
```
