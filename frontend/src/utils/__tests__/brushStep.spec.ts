import {
  ceilToStep,
  cleanNumber,
  dragStep,
  floorToStep,
  rangeStep,
  snapToStep,
  stepDecimals
} from '@/utils/brushStep'
import { describe, expect, it } from 'vitest'

describe('rangeStep', () => {
  it('gives about 200 steps across a ratio', () => {
    // Triaxiality on prod: bin edges -0.2 to 1.6.
    expect(rangeStep(-0.2, 1.6)).toBe(0.001)
    // Lode angle: 0 to 1.
    expect(rangeStep(0, 1)).toBe(0.001)
  })

  it('gives a power of ten that fits the span', () => {
    expect(rangeStep(8, 19)).toBe(0.01) // tensile coupon thickness, mm
    expect(rangeStep(6, 70)).toBe(0.1) // material thickness, mm
    expect(rangeStep(50, 950)).toBe(1) // column depth, mm
    expect(rangeStep(0, 50_000)).toBe(100)
  })

  it('works when the min or the max is 0', () => {
    expect(rangeStep(0, 1.2)).toBe(0.001)
    expect(rangeStep(-1.2, 0)).toBe(0.001)
  })

  it('never goes under 1 for whole numbers', () => {
    // Years: a span of 34 would give 0.1, and a brush on 1995.3.
    expect(rangeStep(1977, 2011)).toBe(0.1)
    expect(rangeStep(1977, 2011, true)).toBe(1)
    expect(rangeStep(0, 50_000, true)).toBe(100)
  })

  it('gives 1 for a single value or a broken range', () => {
    expect(rangeStep(2026, 2026)).toBe(1) // tensile coupons year
    expect(rangeStep(1, 0)).toBe(1)
    expect(rangeStep(0, NaN)).toBe(1)
    expect(rangeStep(0, Infinity)).toBe(1)
  })
})

describe('stepDecimals', () => {
  it('counts the decimals of a step', () => {
    expect(stepDecimals(1)).toBe(0)
    expect(stepDecimals(20)).toBe(0)
    expect(stepDecimals(0.1)).toBe(1)
    expect(stepDecimals(0.005)).toBe(3)
    expect(stepDecimals(0.001)).toBe(3)
    expect(stepDecimals(1e-7)).toBe(7)
  })
})

describe('snapping', () => {
  it('snaps with no float noise', () => {
    expect(snapToStep(0.1 + 0.2, 0.1)).toBe(0.3)
    expect(snapToStep(0.3291, 0.005)).toBe(0.33)
    expect(snapToStep(0.4987, 0.005)).toBe(0.5)
    expect(snapToStep(1999.6, 1)).toBe(2000)
  })

  it('floors and ceils on the grid, negative values too', () => {
    expect(floorToStep(-0.0217, 0.001)).toBe(-0.022)
    expect(ceilToStep(1.46879, 0.001)).toBe(1.469)
    expect(floorToStep(-0.0217, 1)).toBe(-1)
    // A value already on the grid stays where it is.
    expect(floorToStep(0.3, 0.1)).toBe(0.3)
    expect(ceilToStep(0.3, 0.1)).toBe(0.3)
  })

  it('cleans a computed value', () => {
    expect(cleanNumber(0.1 + 0.2)).toBe(0.3)
    expect(cleanNumber(0.00039600000000000003)).toBe(0.000396)
    expect(cleanNumber(1.4)).toBe(1.4)
  })
})

describe('dragStep', () => {
  it('keeps the fine step when one pixel is smaller than it', () => {
    expect(dragStep(1, 0.085)).toBe(1) // 34 years on 400 px
  })

  it('takes the first 1, 2, 5 multiple at least one pixel wide', () => {
    expect(dragStep(0.001, 0.0045)).toBe(0.005) // triaxiality on 400 px
    expect(dragStep(0.001, 0.0015)).toBe(0.002)
    expect(dragStep(0.001, 0.006)).toBe(0.01)
    expect(dragStep(1, 1.35)).toBe(2)
  })

  it('keeps the fine step when the width is unknown', () => {
    expect(dragStep(0.001, Infinity)).toBe(0.001)
    expect(dragStep(0.001, NaN)).toBe(0.001)
  })
})
