import { getSearchValueFromQuery, invertMapping, parseRangeClause } from '@/composables/chart'
import { describe, expect, it } from 'vitest'

describe('invertMapping', () => {
  it('turns a display label back into the raw value', () => {
    const inverse = invertMapping(
      new Map([
        ['False', 'Bare'],
        ['True', 'Composite']
      ])
    )
    expect(inverse.get('Composite')).toBe('True')
    expect(inverse.get('Bare')).toBe('False')
  })

  it('has no entry for an unmapped label, so the `?? label` fallback passes it through', () => {
    const inverse = invertMapping(new Map([['True', 'Composite']]))
    expect(inverse.get('RBS')).toBeUndefined()
    expect(inverse.get('RBS') ?? 'RBS').toBe('RBS')
  })

  it('is empty for an empty mapping', () => {
    expect(invertMapping(new Map()).size).toBe(0)
  })
})

describe('parseRangeClause', () => {
  it('reads a number window, negative and 0 too', () => {
    expect(parseRangeClause('-0.2<<1')).toEqual({ number: [-0.2, 1] })
    expect(parseRangeClause('0<<0.5')).toEqual({ number: [0, 0.5] })
  })

  it('reads a number alone as the window of that value', () => {
    expect(parseRangeClause('2010')).toEqual({ number: [2010, 2010] })
  })

  it('reads a date window', () => {
    expect(parseRangeClause('2020-01-01<<2021-06-30')).toEqual({
      date: ['2020-01-01', '2021-06-30']
    })
  })

  it('reads no window from a clause that is not one', () => {
    // A date brush used to get ['5'], and wrote `5<<undefined` back.
    for (const value of ['=5', '>5', '<5', '1,2', '!0<<1', 'RBS', 'a<<b', '1<<2<<3']) {
      expect(parseRangeClause(value)).toEqual({})
    }
  })

  it('reads no window from an open side, which Number() would make 0', () => {
    expect(parseRangeClause('5<<')).toEqual({})
    expect(parseRangeClause('<<5')).toEqual({})
    expect(parseRangeClause('<<')).toEqual({})
    expect(parseRangeClause('')).toEqual({})
    expect(parseRangeClause(undefined)).toEqual({})
  })
})

describe('getSearchValueFromQuery', () => {
  it('finds the clause of a field, not of a longer one', () => {
    expect(getSearchValueFromQuery('d_b:1<<2;d:3<<4', 'd')).toBe('3<<4')
    expect(getSearchValueFromQuery('d_b:1<<2', 'd')).toBeUndefined()
  })

  it('keeps a value that holds the separator', () => {
    expect(getSearchValueFromQuery('time:=10:30', 'time')).toBe('=10:30')
  })
})
