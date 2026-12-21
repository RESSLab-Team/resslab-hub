import UnitChart from '@/components/commons/charts/UnitChart.vue'
import { mount } from '@vue/test-utils'
import type { EChartsOption, LegendComponentOption } from 'echarts'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

// vue-echarts is stubbed: the test is about the option handed to it, not
// about what ECharts draws. `useUnits` is left real (it needs a Pinia), its
// inputs are empty.
function chartOption(option: EChartsOption) {
  const wrapper = mount(UnitChart, {
    props: { option },
    global: { stubs: { echarts: true, VResponsive: { template: '<div><slot /></div>' } } }
  })
  // vue-echarts registers itself under the name `echarts`.
  const chart = wrapper.findComponent({ name: 'echarts' })
  return chart.props('option') as EChartsOption
}

function legendOf(option: EChartsOption) {
  return chartOption(option).legend as LegendComponentOption
}

type Formatter = (value: number) => string
function xLabel(option: EChartsOption): Formatter {
  return (chartOption(option).xAxis as { axisLabel: { formatter: Formatter } }).axisLabel.formatter
}

describe('UnitChart legend', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('lists the series in the order given and marks dashed ones', () => {
    const legend = legendOf({
      xAxis: { name: 'x' },
      yAxis: { name: 'y' },
      series: [
        { type: 'line', name: 'measured', data: [[0, 1]] },
        { type: 'line', name: 'model', data: [[0, 1]], lineStyle: { type: 'dashed' } },
        { type: 'line', data: [[0, 1]] }
      ]
    })
    const data = legend.data as { name: string; icon?: string }[]
    expect(data.map((entry) => entry.name)).toEqual(['measured', 'model'])
    expect(data[0].icon).toBeUndefined()
    expect(data[1].icon).toMatch(/^path:\/\//)
  })

  it('gives a square to a series drawn as markers only (#519)', () => {
    const legend = legendOf({
      xAxis: { name: 'x' },
      yAxis: { name: 'y' },
      series: [
        { type: 'line', name: 'measured', data: [[0, 1]], lineStyle: { width: 0 } },
        { type: 'line', name: 'model', data: [[0, 1]], lineStyle: { width: 2 } }
      ]
    })
    const data = legend.data as { itemStyle?: { borderWidth?: number } }[]
    expect(data[0].itemStyle?.borderWidth).toBeGreaterThan(0)
    expect(data[1].itemStyle).toBeUndefined()
  })
})

describe('UnitChart axis labels', () => {
  beforeEach(() => setActivePinia(createPinia()))

  const withX = (xs: number[]): EChartsOption => ({
    xAxis: { name: 'x' },
    yAxis: { name: 'y' },
    series: [{ type: 'line', data: xs.map((x) => [x, 1]) }]
  })

  it('keeps 2 digits on a normal axis', () => {
    expect(xLabel(withX([0, 12.5]))(3.14159)).toBe('3.14')
  })

  it('gives a small axis enough digits to tell the ticks apart', () => {
    const format = xLabel(withX([0, 0.0042]))
    expect(format(0.0005)).toBe('0.0005')
    expect(format(0.001)).toBe('0.001')
  })
})
