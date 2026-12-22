import type { ConnectionModel } from '@/backend'
import ConnectionDetail from '@/components/connections/ConnectionDetail.vue'
import i18n from '@/plugins/i18n'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/plugins/axios', () => ({
  connectionsApi: new Proxy({}, { get: () => () => Promise.resolve({ data: [] }) })
}))

const rows = (connection: Partial<ConnectionModel>) =>
  mount(ConnectionDetail, {
    props: { connection: connection as ConnectionModel },
    global: {
      plugins: [i18n, createPinia()],
      stubs: {
        CommonDetail: { template: '<div><slot name="body" /></div>' },
        PropertyItem: { props: ['name'], template: '<p>{{ name }}: <slot /></p>' },
        ZoomableImage: true
      }
    }
  })
    .findAll('p')
    .map((row) => row.text())

describe('ConnectionDetail comments (#532)', () => {
  it('shows the comments right under the backing bar', () => {
    const shown = rows({ backing_bar: true, comments: 'Vertical Stiffener' })
    const index = shown.indexOf('Comments: Vertical Stiffener')
    expect(index).toBeGreaterThan(0)
    expect(shown[index - 1]).toBe('Backing bar: kept in place')
  })

  it.each([null, '', 'Not applicable', 'Not reported'])('hides the row for %j', (comments) => {
    expect(rows({ comments }).some((row) => row.startsWith('Comments'))).toBe(false)
  })
})
