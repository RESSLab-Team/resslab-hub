import DistributionBrush from '@/components/commons/sliders/DistributionBrush.vue'
import { blendHex } from '@/utils/palette'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The component imports VChart directly (script setup resolves it at compile
// time), so `global.stubs` can't reach it, mock the module instead. The stub
// keeps the option, which is what the stacking tests below read.
vi.mock('vue-echarts', () => ({
  default: { name: 'VChartStub', props: ['option'], template: '<div class="v-chart-stub" />' }
}))

/** The number fields, stubbed to plain inputs so their order and values are checkable. */
const VTextFieldStub = {
  props: ['modelValue'],
  template: '<input type="number" :value="modelValue" />'
}

function mountBrush(fields?: 'sides' | 'below') {
  return mount(DistributionBrush, {
    props: { min: 0, max: 100, modelValue: [10, 90], fields },
    global: { stubs: { VChart: true, VTextField: VTextFieldStub } }
  })
}

describe('DistributionBrush field layout', () => {
  it('flanks the chart with the bounds by default', () => {
    const wrapper = mountBrush()
    expect(wrapper.classes()).not.toContain('dist-brush--stacked')
    const children = wrapper.element.children
    expect(children[0].classList.contains('dist-brush__min')).toBe(true)
    expect(children[1].classList.contains('dist-brush__chart')).toBe(true)
    expect(children[2].classList.contains('dist-brush__max')).toBe(true)
  })

  it('keeps the same DOM and marks the root when the bounds go below the chart', () => {
    const wrapper = mountBrush('below')
    expect(wrapper.classes()).toContain('dist-brush--stacked')
    const inputs = wrapper.findAll('input[type="number"]')
    expect(inputs.map((input) => (input.element as HTMLInputElement).value)).toEqual(['10', '90'])
  })
})

/** Three bands, the way DoubleChart hands them over: raw counts, bottom first. */
const bands = [
  { color: '#0072B2', data: [[10, 30] as [number, number], [90, 10] as [number, number]] },
  { color: '#E69F00', data: [[10, 7] as [number, number], [90, 4] as [number, number]] },
  { color: '#009E73', data: [[10, 3] as [number, number], [90, 1] as [number, number]] }
]

function optionOf(props: Record<string, unknown>) {
  const wrapper = mount(DistributionBrush, {
    props: { min: 0, max: 100, series: bands, ...props },
    global: { stubs: { VTextField: VTextFieldStub } }
  })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return wrapper.findComponent({ name: 'VChartStub' }).props('option') as any
}

describe('DistributionBrush stacking', () => {
  it('stacks the bands like the chart above, top band drawn first', () => {
    const series = optionOf({ modelValue: [0, 100] }).series
    expect(series).toHaveLength(3)
    expect(series.map((serie: { data: { value: number[] }[] }) => serie.data[0].value)).toEqual([
      [10, 40], // green on top of amber on top of blue
      [10, 37],
      [10, 30] // blue is the bottom band, so its own count
    ])
    // ECharts' own stack is a no-op on a value x axis, so it must not be set.
    expect(series.some((serie: { stack?: string }) => serie.stack)).toBe(false)
  })

  it('pins the y axis to the stacked total', () => {
    expect(optionOf({ modelValue: [0, 100] }).yAxis.max).toBe(40)
  })

  it('paints every band opaque, muting the slices outside the window', () => {
    const series = optionOf({ modelValue: [0, 50] }).series
    const colorAt = (index: number, point: number) => series[index].data[point].itemStyle.color
    expect(colorAt(2, 0)).toBe('#0072B2') // x = 10, inside the window
    expect(colorAt(2, 1)).toBe(blendHex('#0072B2', '#FFFFFF', 0.72)) // x = 90, outside
    expect(series[2].data[0].itemStyle.opacity).toBeUndefined()
  })

  it('fogs a line brush from its own series, above the bands', () => {
    const series = optionOf({ modelValue: [20, 80], type: 'line' }).series
    expect(series).toHaveLength(4)
    expect(series[0].areaStyle).toEqual({ color: blendHex('#009E73', '#FFFFFF', 0.3), opacity: 1 })
    expect(series[3].data).toEqual([])
    expect(series[3].markArea.data).toHaveLength(2) // left and right of the window
  })
})

/**
 * Triaxiality on prod: 9 bins of 0.2 from -0.2 to 1.6, so the fine step is
 * 0.001 (utils/brushStep.ts). On a 400 px plot one pixel is 0.0045, so a drag
 * snaps to 0.005: it can stop on 0.33 or 0.5, not on 0.328 or 0.3291.
 */
const TRIAX_EDGES = [-0.2, 0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6]

describe('DistributionBrush drag', () => {
  beforeEach(() => {
    // One frame per pointer move, run at once.
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0)
      return 1
    })
    HTMLElement.prototype.setPointerCapture = () => undefined
    HTMLElement.prototype.releasePointerCapture = () => undefined
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    Reflect.deleteProperty(HTMLElement.prototype, 'setPointerCapture')
    Reflect.deleteProperty(HTMLElement.prototype, 'releasePointerCapture')
  })

  function mountTriax(modelValue: [number, number]) {
    const wrapper = mount(DistributionBrush, {
      props: { min: -0.2, max: 1.6, binEdges: TRIAX_EDGES, step: 0.001, modelValue },
      global: { stubs: { VTextField: VTextFieldStub } }
    })
    const overlay = wrapper.find('.dist-brush__overlay')
    overlay.element.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 400, height: 40, right: 400, bottom: 40 }) as DOMRect
    return { wrapper, overlay }
  }

  /** The pixel of a value on the 400 px plot: 9 equal bins of 0.2. */
  const pixelOf = (value: number) => ((value + 0.2) / 0.2) * (400 / 9)

  function lastEmitted(wrapper: ReturnType<typeof mountTriax>['wrapper']) {
    const events = wrapper.emitted('update:modelValue') ?? []
    return events[events.length - 1]?.[0]
  }

  it('stops the low handle on 0.33, not on the pixel value 0.328', async () => {
    const { wrapper, overlay } = mountTriax([-0.2, 1.6])
    const x = pixelOf(0.328)
    await overlay.trigger('pointerdown', { clientX: x, pointerId: 1 })
    await overlay.trigger('pointerup', { clientX: x, pointerId: 1 })
    expect(lastEmitted(wrapper)).toEqual([0.33, 1.6])
    expect(wrapper.emitted('dragend')).toHaveLength(1)
  })

  it('stops the high handle on 0.5', async () => {
    const { wrapper, overlay } = mountTriax([-0.2, 0.6])
    const x = pixelOf(0.5012)
    await overlay.trigger('pointerdown', { clientX: x, pointerId: 1 })
    await overlay.trigger('pointerup', { clientX: x, pointerId: 1 })
    expect(lastEmitted(wrapper)).toEqual([-0.2, 0.5])
  })

  it('reaches the exact end past the plot, so the window can open fully', async () => {
    const { wrapper, overlay } = mountTriax([0.33, 1.6])
    await overlay.trigger('pointerdown', { clientX: pixelOf(0.33), pointerId: 1 })
    await overlay.trigger('pointermove', { clientX: -30, pointerId: 1 })
    await overlay.trigger('pointerup', { clientX: -30, pointerId: 1 })
    expect(lastEmitted(wrapper)).toEqual([-0.2, 1.6])
  })

  it('keeps the width of the window when it moves', async () => {
    const { wrapper, overlay } = mountTriax([0.333, 0.6])
    // The middle third of the window grabs the whole window.
    const middle = (pixelOf(0.333) + pixelOf(0.6)) / 2
    await overlay.trigger('pointerdown', { clientX: middle, pointerId: 1 })
    await overlay.trigger('pointermove', { clientX: middle + 20, pointerId: 1 })
    await overlay.trigger('pointerup', { clientX: middle + 20, pointerId: 1 })
    const [lo, hi] = lastEmitted(wrapper) as [number, number]
    expect(lo).toBe(0.425) // 0.423 under the pointer, snapped
    expect(hi).toBe(0.692) // the same width, 0.267, with no float noise
  })

  it('leaves the window alone on a click in its middle', async () => {
    const { wrapper, overlay } = mountTriax([0.333, 0.6])
    const middle = (pixelOf(0.333) + pixelOf(0.6)) / 2
    await overlay.trigger('pointerdown', { clientX: middle, pointerId: 1 })
    await overlay.trigger('pointerup', { clientX: middle, pointerId: 1 })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('takes a typed value as it is, and opens the side of an empty field', async () => {
    const { wrapper } = mountTriax([0.33, 0.5])
    const [min, max] = wrapper.findAll('input[type="number"]')
    ;(min.element as HTMLInputElement).value = '0.333'
    await min.trigger('change')
    expect(lastEmitted(wrapper)).toEqual([0.333, 0.5])
    ;(max.element as HTMLInputElement).value = ''
    await max.trigger('change')
    expect(lastEmitted(wrapper)).toEqual([0.333, 1.6])
  })
})
