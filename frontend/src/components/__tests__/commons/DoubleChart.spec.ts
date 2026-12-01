import DoubleChart from '@/components/commons/charts/DoubleChart.vue'
import { NAME } from '@/plugins/echarts-theme'
import { dashboardQueryKey } from '@/composables/dashboard'
import { mount } from '@vue/test-utils'
import type { EChartsOption, LegendComponentOption, TitleComponentOption } from 'echarts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

// A local i18n instance: the real plugin reads localStorage at import time.
vi.mock('@/plugins/i18n', async () => {
  const { createI18n } = await import('vue-i18n')
  const messages = { en: { test: { connection_type: 'Connection type', beam: 'Beam' } } }
  return { default: createI18n({ legacy: false, locale: 'en', messages }) }
})

// DoubleChart mounts ECharts by hand through useEChart. Keep the option getter
// it gets, the test is about that option, not about what ECharts draws.
// The handlers too (click, legend), to fire them by hand.
const captured = vi.hoisted(() => ({
  option: undefined as undefined | (() => unknown),
  handlers: {} as Record<string, (params: unknown) => void>
}))
vi.mock('@/composables/useEChart', () => ({
  useEChart: (
    _el: unknown,
    initial: () => unknown,
    handlers: Record<string, (params: unknown) => void> = {}
  ) => {
    captured.option = initial
    captured.handlers = handlers
    return { render: () => undefined, getInstance: () => undefined }
  }
}))

// jsdom has no canvas: give the text a width that grows with its length.
vi.mock('@/components/commons/charts/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/components/commons/charts/utils')>()),
  measureTextWidth: (text: string) => text.length * 7
}))

const counts = [
  { names: ['A', 'WUF-B'], value: 3 },
  { names: ['A', 'RBS'], value: 2 },
  { names: ['B', 'RBS'], value: 1 }
]

describe('DoubleChart header', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      }
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  it('shows the legend title in muted ink, with room before the first item', () => {
    mount(DoubleChart, {
      props: {
        fields: ['beam', 'connection_type'],
        labelPrefix: 'test.',
        counts,
        allCounts: counts
      }
    })
    const option = captured.option?.() as EChartsOption
    const title = option.title as TitleComponentOption
    const legend = option.legend as LegendComponentOption
    expect(title.text).toBe('Connection type')
    expect(title.textStyle?.color).toBe(NAME)
    // The legend starts after the title text plus a gap of at least 20 px.
    const titleWidth = 'Connection type'.length * 7
    expect((legend.left as number) - (title.left as number)).toBeGreaterThanOrEqual(titleWidth + 20)
  })
})

/** The brush, stubbed: the tests read the props DoubleChart gives it. */
const BrushStub = {
  name: 'DistributionBrushStub',
  props: ['modelValue', 'min', 'max', 'step', 'binEdges', 'series', 'type'],
  template: '<div class="brush-stub" />'
}

/** Triaxiality-like counts: ratios from -0.02 to 1.47, two specimen types, 80
 *  rows, so Sturges gives 8 thresholds and bins of 0.2 from -0.2 to 1.6. */
const ratioCounts = [
  { names: ['-0.0217', 'CNT'], value: 20 },
  { names: ['0.33', 'CNT'], value: 20 },
  { names: ['0.58', 'GP'], value: 20 },
  { names: ['1.4688', 'GP'], value: 20 }
]
const yearCounts = [
  { names: ['1977', 'CNT'], value: 2 },
  { names: ['1995', 'GP'], value: 3 },
  { names: ['2011', 'GP'], value: 1 }
]

describe('DoubleChart number brush', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      }
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  function mountHistogram(props: Record<string, unknown>, query?: string) {
    return mount(DoubleChart, {
      props: { fields: ['triax', 'specimen_type'], type: 'bar', ...props },
      global: {
        stubs: { DistributionBrush: BrushStub },
        provide: { [dashboardQueryKey as symbol]: ref(query) }
      }
    })
  }

  it('shows the brush when the min is 0', () => {
    const wrapper = mountHistogram({ numberMin: 0, numberMax: 1.2, allCounts: ratioCounts })
    expect(wrapper.findComponent(BrushStub).exists()).toBe(true)
  })

  it('gives a ratio a fine step, not 1', () => {
    const wrapper = mountHistogram({
      numberMin: -0.0217,
      numberMax: 1.4688,
      allCounts: ratioCounts,
      counts: ratioCounts
    })
    const brush = wrapper.findComponent(BrushStub)
    const edges = brush.props('binEdges') as number[]
    expect([edges[0], edges[edges.length - 1]]).toEqual([-0.2, 1.6])
    expect(brush.props('step')).toBe(0.001)
  })

  it('never steps a year under 1', () => {
    const wrapper = mountHistogram({
      type: 'line',
      numberMin: 1977,
      numberMax: 2011,
      allCounts: yearCounts
    })
    expect(wrapper.findComponent(BrushStub).props('step')).toBe(1)
  })

  it('removes the clause when the window opens fully', async () => {
    const wrapper = mountHistogram(
      { numberMin: -0.0217, numberMax: 1.4688, allCounts: ratioCounts, numberRange: [0.33, 0.5] },
      'triax:0.33<<0.5'
    )
    const brush = wrapper.findComponent(BrushStub)
    const edges = brush.props('binEdges') as number[]
    brush.vm.$emit('update:modelValue', [edges[0], edges[edges.length - 1]])
    await wrapper.setProps({ numberRange: [edges[0], edges[edges.length - 1]] })
    expect(wrapper.emitted('change:searches')?.at(-1)).toEqual(['triax', undefined])
  })

  it('does not echo the clause it already shows', async () => {
    const wrapper = mountHistogram(
      { numberMin: -0.0217, numberMax: 1.4688, allCounts: [] },
      'triax:0.33<<0.5'
    )
    await wrapper.setProps({ numberRange: [0.33, 0.5] })
    expect(wrapper.emitted('change:searches')).toBeUndefined()
  })

  it('leaves alone a clause that is no window', async () => {
    // `>0.5` from a URL: the brush shows fully open, and must not remove it
    // when the bins arrive and the extent moves.
    const wrapper = mountHistogram({ numberMin: -0.0217, numberMax: 1.4688 }, 'triax:>0.5')
    await wrapper.setProps({ allCounts: ratioCounts })
    expect(wrapper.emitted('change:searches')).toBeUndefined()
  })
})

describe('DoubleChart clicks', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      }
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  function mountCategories() {
    const mapping = new Map([
      ['True', 'Composite'],
      ['False', 'Bare']
    ])
    const slabCounts = [
      { names: ['RBS', 'True'], value: 3 },
      { names: ['RBS', 'False'], value: 1 }
    ]
    return mount(DoubleChart, {
      props: {
        fields: ['connection_type', { id: 'slab', mapping }],
        type: 'bar',
        counts: slabCounts,
        allCounts: slabCounts
      }
    })
  }

  it('filters a bar on exactly its values', () => {
    const wrapper = mountCategories()
    captured.handlers.click({ name: 'RBS', seriesId: 'True' })
    // `=RBS`, not `RBS`, which would also keep `RBS-b`.
    expect(wrapper.emitted('change:searches')).toEqual([
      ['connection_type', '=RBS'],
      ['slab', '=True']
    ])
  })

  it('filters a legend entry on exactly its raw value', () => {
    const wrapper = mountCategories()
    captured.handlers.legendselectchanged({ name: 'Bare', selected: {} })
    expect(wrapper.emitted('change:searches')).toEqual([['slab', '=False']])
  })
})
