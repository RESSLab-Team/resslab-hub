import { fileURLToPath } from 'node:url'
import { mergeConfig } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'
import viteConfig from './vite.config'

export default mergeConfig(
  viteConfig,
  defineConfig({
    resolve: {
      // https://github.com/vitest-dev/vitest/issues/1452
      mainFields: ['module']
    },
    test: {
      server: {
        deps: {
          inline: ['echarts', 'vuetify']
        }
      },
      environment: 'jsdom',
      // One environment per worker, not per file: twice as fast.
      // vitest.setup.ts cleans it before each file.
      isolate: false,
      // More workers only repeat the same loading: 4 is as fast as 15.
      maxWorkers: 4,
      setupFiles: ['./vitest.setup.ts'],
      // Node 25+ has its own global localStorage, undefined without
      // --localstorage-file, and it hides the jsdom one. Turn it off so the
      // specs see jsdom's storage on every Node version.
      execArgv: ['--no-experimental-webstorage'],
      exclude: [...configDefaults.exclude, 'e2e/*'],
      root: fileURLToPath(new URL('./', import.meta.url)),
      coverage: {
        provider: 'v8',
        // text -> terminal summary, html -> browsable report, lcov -> CI tools
        reporter: ['text', 'html', 'lcov'],
        reportsDirectory: './coverage',
        // Count every source file, even ones no test imports, so the percentage
        // reflects the real codebase rather than only what's already covered.
        all: true,
        include: ['src/**/*.{ts,js,vue}'],
        exclude: [
          'src/backend/**', // generated OpenAPI client
          'src/**/*.spec.ts',
          'src/**/__tests__/**',
          'src/main.ts',
          'src/**/*.d.ts'
        ]
      }
    }
  })
)
