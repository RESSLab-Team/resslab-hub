import { vi } from 'vitest'

// The spec files share one environment per worker (`isolate: false` in
// vitest.config.ts), because a fresh jsdom + Vue + Vuetify for each file took
// most of the time. This runs before each file, so a file never starts with
// what the previous one left.

// Without this, `vi.mock` does nothing when an earlier file already loaded the
// module that imports the mocked one.
vi.resetModules()

vi.useRealTimers()
vi.unstubAllGlobals()
vi.restoreAllMocks()
localStorage.clear()
sessionStorage.clear()
document.body.innerHTML = ''
