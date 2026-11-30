import SingleChart from '@/components/commons/charts/SingleChart.vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

// A local i18n instance: the real plugin reads localStorage at import time.
vi.mock('@/plugins/i18n', async () => {
  const { createI18n } = await import('vue-i18n')
  return { default: createI18n({ legacy: false, locale: 'en', messages: { en: {} } }) }
})

// SingleChart mounts ECharts by hand through useEChart: keep its click handler
// to fire it by hand.
const captured = vi.hoisted(() => ({ handlers: {} as Record<string, (params: unknown) => void> }))
vi.mock('@/composables/useEChart', () => ({
  useEChart: (
    _el: unknown,
    _option: () => unknown,
    handlers: Record<string, (params: unknown) => void> = {}
  ) => {
    captured.handlers = handlers
    return { render: () => undefined, getInstance: () => undefined }
  }
}))

function mountTreemap(mapping?: Map<string, string>) {
  return mount(SingleChart, {
    props: {
      field: 'slab',
      counts: [
        { name: 'True', value: 3 },
        { name: 'False', value: 1 }
      ],
      mapping
    },
    shallow: true
  })
}

describe('SingleChart click', () => {
  it('filters a tile on exactly its value', () => {
    const wrapper = mountTreemap()
    captured.handlers.click({ seriesId: 'connection_type', name: 'RBS', data: {} })
    // `=RBS`, not `RBS`, which would also keep `RBS-b`.
    expect(wrapper.emitted('change:searches')).toEqual([['connection_type', '=RBS']])
  })

  it('filters a renamed tile on its raw value', () => {
    const mapping = new Map([
      ['True', 'Composite'],
      ['False', 'Bare']
    ])
    const wrapper = mountTreemap(mapping)
    captured.handlers.click({ seriesId: 'slab', name: 'Composite', data: { originalName: 'True' } })
    expect(wrapper.emitted('change:searches')).toEqual([['slab', '=True']])
  })

  it('keeps a value with a comma in one piece', () => {
    const wrapper = mountTreemap()
    captured.handlers.click({ seriesId: 'author', name: 'Fell, Kanvinde', data: {} })
    expect(wrapper.emitted('change:searches')).toEqual([['author', '=Fell, Kanvinde']])
  })
})
