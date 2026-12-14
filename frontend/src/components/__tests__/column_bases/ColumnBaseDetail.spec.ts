import type { ColumnBaseModel } from '@/backend'
import ColumnBaseDetail from '@/components/column_bases/ColumnBaseDetail.vue'
import i18n from '@/plugins/i18n'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/plugins/axios', () => ({
  columnBasesApi: new Proxy({}, { get: () => () => Promise.resolve({ data: [] }) })
}))

/** The columns and the text of the axial load rows. */
const axialLoadRows = (columnBase: Partial<ColumnBaseModel>) =>
  mount(ColumnBaseDetail, {
    props: { columnBase: columnBase as ColumnBaseModel },
    global: {
      plugins: [i18n, createPinia()],
      stubs: {
        CommonDetail: { template: '<div><slot name="parameters" /></div>' },
        PropertyItem: { props: ['column'], template: '<p :data-column="column"><slot /></p>' }
      }
    }
  })
    .findAll('[data-column^="p_kn"]')
    .map((row) => [row.attributes('data-column'), row.text()])

// #232: a constant axial load is in p_kn, the limits of a varying one in
// p_kn_c (compression) and p_kn_t (tension).
describe('ColumnBaseDetail axial load', () => {
  it('shows p_kn alone when the load was constant, also when it is 0', () => {
    expect(axialLoadRows({ p_kn: 540, p_kn_c: null, p_kn_t: null })).toEqual([['p_kn', '540.0']])
    expect(axialLoadRows({ p_kn: 0, p_kn_c: null, p_kn_t: null })).toEqual([['p_kn', '0.0']])
  })

  it('shows the two limits when the load varied', () => {
    expect(axialLoadRows({ p_kn: null, p_kn_c: 240, p_kn_t: -80 })).toEqual([
      ['p_kn_c', '240.0'],
      ['p_kn_t', '-80.0']
    ])
  })

  it('shows only the limit that has a value', () => {
    expect(axialLoadRows({ p_kn: null, p_kn_c: 240, p_kn_t: null })).toEqual([['p_kn_c', '240.0']])
  })

  it('keeps the p_kn row when no value is known', () => {
    const rows = axialLoadRows({ p_kn: null, p_kn_c: null, p_kn_t: null, not_reported: [] })
    expect(rows.map(([column]) => column)).toEqual(['p_kn'])
  })
})
