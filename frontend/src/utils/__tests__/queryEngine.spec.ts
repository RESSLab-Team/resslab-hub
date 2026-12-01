import {
  compileQuery,
  filterRows,
  formatValue,
  inferFieldTypes,
  type Row
} from '@/utils/queryEngine'
import { describe, expect, it } from 'vitest'

const rows: Row[] = [
  { id: '1', connection_type: 'WUF-W', date: 2005, slab: true, t_dp: 10, section_b: 'W24' },
  { id: '2', connection_type: 'RBS', date: 2010, slab: false, t_dp: 0, section_b: 'W36' },
  { id: '3', connection_type: 'WUF-B', date: 1998, slab: true, t_dp: 5, section_b: null }
]
const types = inferFieldTypes(rows)

function ids(query: string): string[] {
  return filterRows(rows, query, types).map((row) => row.id as string)
}

describe('queryEngine.inferFieldTypes', () => {
  it('infers types from the first defined value, skipping nulls', () => {
    expect(types).toMatchObject({
      id: 'string',
      connection_type: 'string',
      date: 'number',
      slab: 'boolean',
      t_dp: 'number',
      section_b: 'string'
    })
  })
})

describe('queryEngine.filterRows', () => {
  it('returns all rows for an empty query', () => {
    expect(ids('')).toEqual(['1', '2', '3'])
  })

  it('string field: case-insensitive substring (ilike)', () => {
    expect(ids('connection_type:wuf')).toEqual(['1', '3'])
  })

  it('string field: % acts as a wildcard (e.g. option "exterior%")', () => {
    expect(ids('connection_type:WUF-%')).toEqual(['1', '3'])
  })

  it('comma → value-in-set', () => {
    expect(ids('connection_type:WUF-W,RBS')).toEqual(['1', '2'])
  })

  it('an empty cell is out of every range, like NULL in SQL', () => {
    // Number(null) is 0: these used to keep the rows with no value.
    const sparse: Row[] = [
      { id: '1', triax: 0.33 },
      { id: '2', triax: null },
      { id: '3', triax: 0 },
      { id: '4', triax: undefined },
      { id: '5', triax: -0.4 }
    ]
    const sparseTypes = inferFieldTypes(sparse)
    const pick = (query: string) =>
      filterRows(sparse, query, sparseTypes).map((row) => row.id as string)
    expect(pick('triax:-0.2<<1')).toEqual(['1', '3'])
    expect(pick('triax:<0.1')).toEqual(['3', '5'])
    expect(pick('triax:>-1')).toEqual(['1', '3', '5'])
  })

  it('a ratio with an empty side is out of every range', () => {
    const sparse: Row[] = [
      { id: '1', a: 1, b: 2 },
      { id: '2', a: null, b: 2 },
      { id: '3', a: 0, b: 2 }
    ]
    const sparseTypes = inferFieldTypes(sparse)
    const pick = (query: string) =>
      filterRows(sparse, query, sparseTypes).map((row) => row.id as string)
    expect(pick('a/b:0<<1')).toEqual(['1', '3'])
  })

  it('<< → inclusive numeric range', () => {
    expect(ids('date:2000<<2008')).toEqual(['1'])
    expect(ids('date:1998<<2010')).toEqual(['1', '2', '3'])
  })

  it('< and > → numeric comparison', () => {
    expect(ids('t_dp:>0')).toEqual(['1', '3'])
    expect(ids('t_dp:<5')).toEqual(['2'])
  })

  it('leading ! negates the predicate', () => {
    expect(ids('connection_type:!wuf')).toEqual(['2'])
  })

  it('number field → exact equality', () => {
    expect(ids('date:2010')).toEqual(['2'])
  })

  it('boolean field → equality', () => {
    expect(ids('slab:true')).toEqual(['1', '3'])
    expect(ids('slab:false')).toEqual(['2'])
  })

  it('global search (no colon) spans every field', () => {
    expect(ids('%W36%')).toEqual(['2'])
    expect(ids('%wuf%')).toEqual(['1', '3'])
  })

  it('negated global search', () => {
    // "no field equals exactly RBS" — true for every row (they all have other fields)
    expect(ids('!RBS')).toEqual(['1', '2', '3'])
  })

  it('; combines clauses with AND', () => {
    expect(ids('slab:true;date:2000<<2010')).toEqual(['1'])
  })
})

describe('queryEngine.formatValue', () => {
  it('matches the backend __format_value + str() output', () => {
    expect(formatValue(null)).toBe('NA')
    expect(formatValue(undefined)).toBe('NA')
    expect(formatValue(Number.NaN)).toBe('NR')
    expect(formatValue(true)).toBe('True')
    expect(formatValue(false)).toBe('False')
    expect(formatValue(2005)).toBe('2005')
    expect(formatValue(1.5)).toBe('1.5')
    expect(formatValue('WUF-W')).toBe('WUF-W')
  })
})

describe('queryEngine.compileQuery memoization', () => {
  it('returns the same predicate for a repeated (query, fieldTypes) pair', () => {
    const first = compileQuery('connection_type:WUF', types)
    const second = compileQuery('connection_type:WUF', types)
    expect(second).toBe(first)
  })

  it('recompiles when the query or the fieldTypes object changes', () => {
    const base = compileQuery('connection_type:WUF', types)
    const otherQuery = compileQuery('connection_type:RBS', types)
    expect(otherQuery).not.toBe(base)
    const otherTypes = inferFieldTypes(rows)
    const otherTypesPredicate = compileQuery('connection_type:WUF', otherTypes)
    expect(otherTypesPredicate).not.toBe(base)
  })

  it('memoized predicates filter identically to fresh compiles', () => {
    const memoized = compileQuery('date:2000<<2010', types)
    expect(rows.filter(memoized).map((row) => row.id)).toEqual(['1', '2'])
    // Reusable: a second pass over the same predicate gives the same result.
    expect(rows.filter(memoized).map((row) => row.id)).toEqual(['1', '2'])
  })
})

describe('queryEngine.filterRows memoization', () => {
  it('returns the identical array for a repeated (rows, query) pair', () => {
    const first = filterRows(rows, 'connection_type:WUF', types)
    const second = filterRows(rows, 'connection_type:WUF', types)
    expect(second).toBe(first)
    // a different query recomputes
    expect(filterRows(rows, 'connection_type:RBS', types)).not.toBe(first)
  })

  it('recomputes when the rows array identity changes', () => {
    const first = filterRows(rows, 'connection_type:WUF', types)
    const otherRows = [...rows]
    const second = filterRows(otherRows, 'connection_type:WUF', types)
    expect(second).not.toBe(first)
    expect(second).toEqual(first)
  })

  // A dashboard frame interleaves the committed query with the parallel chart's
  // self-excluded one; a single-entry memo missed on every call in that order.
  it('keeps both queries cached when two alternate (parallel-chart interleave)', () => {
    const a = filterRows(rows, 'slab:true', types)
    const b = filterRows(rows, 'date:1998<<2010', types)
    expect(filterRows(rows, 'slab:true', types)).toBe(a)
    expect(filterRows(rows, 'date:1998<<2010', types)).toBe(b)
    expect(compileQuery('slab:true', types)).toBe(compileQuery('slab:true', types))
  })

  it('evicts the coldest query past capacity, still filtering correctly', () => {
    const oldest = filterRows(rows, 't_dp:>0', types)
    // 24 further distinct queries push the first one out of a 24-slot memo.
    const recent = Array.from({ length: 24 }, (_, i) => `date:>${1900 + i}`)
    recent.forEach((query) => filterRows(rows, query, types))
    const evicted = filterRows(rows, 't_dp:>0', types)
    expect(evicted).not.toBe(oldest)
    expect(evicted).toEqual(oldest)
    // the most recent query is still warm
    expect(filterRows(rows, recent[23], types)).toBe(filterRows(rows, recent[23], types))
  })

  it('caches per rows array, so two datasets do not evict each other', () => {
    const otherRows = [...rows]
    const first = filterRows(rows, 'connection_type:WUF', types)
    const other = filterRows(otherRows, 'connection_type:WUF', types)
    expect(filterRows(rows, 'connection_type:WUF', types)).toBe(first)
    expect(filterRows(otherRows, 'connection_type:WUF', types)).toBe(other)
  })

  it('drops cached results when the same rows are paired with new field types', () => {
    const first = filterRows(rows, 'connection_type:WUF', types)
    const otherTypes = inferFieldTypes(rows)
    const second = filterRows(rows, 'connection_type:WUF', otherTypes)
    expect(second).not.toBe(first)
    expect(second).toEqual(first)
  })
})

describe('queryEngine exact match (`=`)', () => {
  it('takes a value holding a comma as one value, not as a set', () => {
    const rows = [
      { name: 'Fell, Kanvinde & Deierlein' },
      { name: 'Fell' },
      { name: ' Kanvinde & Deierlein' }
    ]
    const types = { name: 'string' as const }
    expect(filterRows(rows, 'name:=Fell, Kanvinde & Deierlein', types)).toEqual([rows[0]])
    expect(filterRows(rows, 'name:!=Fell, Kanvinde & Deierlein', types)).toEqual(rows.slice(1))
  })

  it('matches the whole value, not a substring', () => {
    // The default string predicate would also keep 'WUF-W' and 'WUF-B'.
    expect(ids('connection_type:=WUF-W')).toEqual(['1'])
    expect(ids('connection_type:WUF')).toEqual(['1', '3'])
  })

  it('is case-sensitive, unlike the ilike default', () => {
    expect(ids('connection_type:=wuf-w')).toEqual([])
  })

  it('matches nulls through the NA sentinel', () => {
    expect(ids('section_b:=NA')).toEqual(['3'])
  })

  it('tells a not reported null (NR) from a not applicable one (NA), #427', () => {
    const listed: Row[] = [
      { id: '1', f_um: 400, not_reported: [] },
      { id: '2', f_um: null, not_reported: ['f_um'] },
      { id: '3', f_um: null, not_reported: [] }
    ]
    const listedTypes = inferFieldTypes(listed)
    const pick = (query: string) =>
      filterRows(listed, query, listedTypes).map((row) => row.id as string)
    expect(pick('f_um:=NR')).toEqual(['2'])
    expect(pick('f_um:=NA')).toEqual(['3'])
    expect(pick('f_um:NR,NA')).toEqual(['2', '3'])
    expect(pick('f_um:!=NR')).toEqual(['1', '3'])
    // The list itself is not a field: the global search never matches its names.
    expect(listedTypes.not_reported).toBeUndefined()
    expect(pick('%f_um%')).toEqual([])
  })

  it('matches numbers and booleans by their formatted value', () => {
    expect(ids('date:=2005')).toEqual(['1'])
    expect(ids('slab:=True')).toEqual(['1', '3'])
  })

  it('negates with a leading !', () => {
    expect(ids('connection_type:!=WUF-W')).toEqual(['2', '3'])
  })
})
