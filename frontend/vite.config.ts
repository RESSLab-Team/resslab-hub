import { dirname, resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'

import VueI18nPlugin from '@intlify/unplugin-vue-i18n/vite'
import dsv from '@rollup/plugin-dsv'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import vuetify from 'vite-plugin-vuetify'

// Strips the EPFL cookie-consent tags in dev only — their consent cookie is
// scoped to the registrable domain, which the browser rejects on localhost /
// tunnel hosts, so the banner reappears on every load. Production keeps them.
function stripCookieConsentInDev() {
  return {
    name: 'strip-cookie-consent-dev',
    apply: 'serve' as const,
    transformIndexHtml(html: string) {
      // Match the complete tags (the <link> spans several lines), not single
      // lines, so a partial strip can't leave broken markup behind.
      return html
        .replace(/<link[^>]*epfl-cookie-consent\.css[\s\S]*?\/>\s*/g, '')
        .replace(/<script[^>]*epfl-cookie-consent\.js[^>]*><\/script>\s*/g, '')
    }
  }
}

// vite-plugin-vuetify rewrites every <v-...> in a template into a deep import
// (e.g. vuetify/components/VCard). Vite's dep optimizer discovers these lazily
// as each page first renders, and every newly-seen batch triggers a re-optimize
// followed by a full-page reload — the cascade that makes the first dev load
// crawl (and throws transient "chunk does not exist" 404s mid-reload). Listing
// the component MODULES the app uses up front folds them into the initial cold
// pass, so none is discovered late. Sub-components share their parent's module
// (VCardText -> VCard, VCol/VRow/VSpacer -> VGrid, VListItem -> VList,
// VDataTableServer -> VDataTable). We list only used components on purpose:
// blindly including all of vuetify pulls in modules that fail to optimize (e.g.
// the deprecated VOverflowBtn has a broken CSS import). When a new <v-...> tag
// is added, add its module here too; until then it just costs one extra reload.
const VUETIFY_COMPONENTS = [
  'VAlert',
  'VApp',
  'VBtn',
  'VBtnGroup',
  'VBtnToggle',
  'VCard',
  'VCheckbox',
  'VDataTable',
  'VDialog',
  'VDivider',
  'VGrid',
  'VIcon',
  'VImg',
  'VList',
  'VMenu',
  'VRangeSlider',
  'VResponsive',
  'VSelect',
  'VSnackbar',
  'VTable',
  'VTextField',
  'VTooltip'
].map((name) => `vuetify/components/${name}`)

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    stripCookieConsentInDev(),
    vue(),
    vuetify({
      styles: { configFile: 'src/settings.scss' }
    }),
    VueI18nPlugin({
      include: resolve(dirname(fileURLToPath(import.meta.url)), './src/locales/**')
    }),
    dsv({
      processRow: (row) => {
        Object.keys(row).forEach((key) => {
          const value = row[key]
          if (value !== undefined) {
            const numberValue = Number(value)
            const newValue = isNaN(numberValue) ? value : numberValue
            row[key] = newValue as string
          }
        })
        return row
      }
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  // Dev-only startup tuning. Pre-bundle the heavy deps in a single cold pass so
  // Vite never discovers one mid-session and forces a full-page reload, and warm
  // the entry/home modules on boot so the first page is ready sooner. No effect
  // on `vite build`.
  optimizeDeps: {
    include: [
      'vue',
      'vue-router',
      'pinia',
      'axios',
      'vue-i18n',
      'vue-echarts',
      'echarts',
      'mathjs',
      'lodash',
      // Home renders the overview map (lazily), so pre-bundle maplibre too.
      'maplibre-gl',
      // Every other bare specifier imported under src/, including the echarts
      // subpath imports and echarts-gl (3D fragility pages): folding them all
      // into the one cold pass means no navigation can ever discover a dep
      // mid-session and force a re-optimize + full reload. The .vite cache
      // persists across restarts, so the cold pass is a one-time cost.
      '@mdi/js',
      '@stdlib/stats-base-dists-lognormal-cdf',
      'colormap',
      'd3-array',
      'downloadjs',
      'echarts/charts',
      'echarts/components',
      'echarts/core',
      'echarts/renderers',
      'echarts-gl/charts',
      'echarts-gl/components',
      'hex-rgb',
      'vue-gtag',
      // Every Vuetify component the app uses — the main source of the reload
      // cascade (see VUETIFY_COMPONENTS above).
      ...VUETIFY_COMPONENTS
    ]
  },
  server: {
    // Git worktrees run one Vite per branch; wt-setup.sh puts the branch's port in
    // .env.worktree and tmux-dev.sh exports it. The main checkout keeps 5173.
    port: Number(process.env.FRONTEND_PORT) || 5173,
    // Same-origin in dev, the way Traefik makes it same-origin in the
    // deployments: /api goes to the backend with the prefix stripped, so the
    // session cookie is a first-party cookie here too and no CORS layer is
    // needed (#247). changeOrigin is deliberately off: the backend's CSRF check
    // compares Origin against Host, and rewriting Host would break that.
    proxy: {
      '/api': {
        target: `http://127.0.0.1:${Number(process.env.BACKEND_PORT) || 8000}`,
        rewrite: (path: string) => path.replace(/^\/api/, '')
      },
      // The docs site, when `make docs-serve` runs. In the deployments the
      // ingress sends /docs to the docs image.
      '/docs': {
        target: `http://127.0.0.1:${Number(process.env.DOCS_PORT) || 8100}`
      }
    },
    warmup: {
      // Warm every route view; Vite transforms their whole import graphs in the
      // background right after boot, so first navigation to any route is instant
      // instead of paying an on-demand transform waterfall (incl. the 15k-line
      // generated backend client).
      clientFiles: ['./src/main.ts', './src/App.vue', './src/views/**/*.vue']
    }
  },
  build: {
    rolldownOptions: {
      output: {
        // Pin the heavy, rarely-updated libraries into their own chunks so an
        // app-code edit doesn't rename (and re-download) half a megabyte of
        // framework on every deploy. Without this, the bundler smears echarts
        // across whichever app chunks first import it (SimpleTable, UnitChart, ...).
        // echarts-gl/claygl are NOT pinned: they already isolate into the lazy
        // 3D-chart chunk, and pinning them here would load them eagerly with
        // every chart page.
        codeSplitting: {
          groups: [
            // A group also takes the dependencies of its modules. vue-echarts
            // imports vue, so vendor must be matched first (higher priority).
            // If not, vue lands in the echarts chunk and every page loads it.
            {
              name: 'vendor',
              test: /node_modules\/(@vue|vue|vue-router|pinia|vue-i18n|@intlify|vue-demi)\//,
              priority: 3
            },
            // Only what the first page needs ($initial): the route-only
            // components (VSelect, ...) stay in their lazy chunks. Our main
            // sheet is in this group because it declares the cascade layers.
            // If Vuetify's CSS is in another file that loads before it,
            // vuetify.reset wins over the components and removes their padding
            // (see src/assets/styles/index.css).
            {
              name: 'vuetify-base',
              test: /node_modules\/vuetify\/|src\/assets\/styles\/index\.css/,
              tags: ['$initial'],
              priority: 2
            },
            {
              name: 'echarts',
              test: /node_modules\/(echarts|zrender|vue-echarts|resize-detector)\//,
              priority: 1
            }
          ]
        }
      }
    }
  }
})
