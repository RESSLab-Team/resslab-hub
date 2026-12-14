/* ============================================================
   RESSLab Hub — brutalist ECharts theme (EPFL design handoff)
   Passed to each <v-chart> as `:theme` (vue-echarts 8 keeps its inject key
   private), and to `init()` in composables/useEChart.ts.

   Design language (from the handoff's charts-lib.js):
     · hairline axes  (#C1C1C1)
     · very light, solid gridlines  (#ECECEC)
     · muted grey tick labels  (#8E8E8E)
     · square markers  (symbol: 'rect') — circles are never used
     · square bar corners
     · restrained red reserved for selection/emphasis, not series fills

   NOTE: ECharts measures/renders text from a literal font string — CSS
   custom properties (var(--font-sans)) do NOT resolve here, so the Suisse
   stack is inlined to mirror epfl-tokens.css.
   ============================================================ */

import { colorPalette } from '@/utils/palette'

// Exported so components can measure text in the exact font ECharts renders
// (e.g. laying the legend out inline after a title — see DoubleChart.vue).
export const SANS = "'Suisse Int\\'l', 'SuisseIntl', Arial, 'Helvetica Neue', Helvetica, sans-serif"

/**
 * A line series drawn as points only: measured values with nothing known
 * between them (#519). The theme gives the marker.
 */
export const MARKERS_ONLY = { showSymbol: true, lineStyle: { width: 0 } }

// Also exported for charts that must restate axis chrome locally because a
// theme default outranks their component (e.g. SimpleParallelChart: the
// theme's valueAxis hides axisLine, which would drop every parallel spine).
export const AXIS = '#c1c1c1' // hairline axis line
const GRID = '#ececec' // very light gridline
export const TICK = '#8e8e8e' // tick label ink
export const NAME = '#6e6e73' // muted axis-name ink (uniform across every chart)
export const INK = '#212121' // soft black
// Undifferentiated "density" ink for many-line charts where hue carries no
// information (the parallel-coordinates hairball).
export const INK_SLATE = '#5b6b78'
// The one place EPFL red (epfl-tokens.css --epfl-red) enters a chart: brush
// bands and selected/hovered lines. Never a series fill.
export const RED = '#e30713'
// Data already in the database, drawn behind a submission on the curation
// review (#268): epfl-tokens.css --data-existing (gray-500, the TICK grey).
// The submission itself is RED (--data-submitted).
export const EXISTING = '#8e8e8e'

// Categorical series palette: Option F from #388 (IBM Carbon). The single
// definition lives in utils/palette.ts. EPFL red stays reserved for
// selection/emphasis and is never a series color.
const SERIES = colorPalette

const axisCommon = {
  axisLine: { lineStyle: { color: AXIS, width: 1 } },
  axisTick: { lineStyle: { color: AXIS, width: 1 } },
  axisLabel: { color: TICK, fontFamily: SANS, fontSize: 11 },
  splitLine: { lineStyle: { color: GRID, width: 1, type: 'solid' } },
  // Axis names (titles): one treatment everywhere — muted grey, regular weight
  // (never black/bold), matching the tick labels above.
  nameTextStyle: { color: NAME, fontFamily: SANS, fontWeight: 'normal' as const, fontSize: 11 }
}

export const echartsTheme = {
  color: SERIES,
  backgroundColor: 'transparent',
  textStyle: { fontFamily: SANS },

  // A tooltip is raw DOM hung outside the chart, so Vuetify's square-corner /
  // no-shadow rules in app.css never reach it and it keeps ECharts' rounded,
  // drop-shadowed, system-font default. Restate the house style here, where
  // every chart in the app picks it up: flat, hairline-bordered, Suisse.
  tooltip: {
    backgroundColor: '#fff',
    borderColor: AXIS,
    borderWidth: 1,
    borderRadius: 0,
    padding: [8, 10],
    textStyle: { color: INK, fontFamily: SANS, fontSize: 12 },
    extraCssText: 'box-shadow: none;'
  },

  // Snappy filter updates: a short, linear transition instead of ECharts' default
  // ~1s elasticOut ENTER animation, which (under setOption notMerge) replayed in
  // full on every chart on every filter tick — the main source of perceived lag.
  // Set in the theme so it applies to every <v-chart> and survives notMerge
  // (which discards only the user option, not the theme).
  animation: true,
  animationDuration: 300,
  animationDurationUpdate: 300,
  animationEasing: 'cubicOut' as const,
  animationEasingUpdate: 'cubicOut' as const,
  animationThreshold: 1000, // skip animation entirely past 1000 elements (parallel safety net)

  title: {
    textStyle: { color: INK, fontFamily: SANS, fontWeight: 'normal' as const }
  },

  // ECharts 6 shrinks the grid so axis names and labels stay inside the canvas
  // ('all' by default). ECharts 5 did not. Keep the v5 layout: the thumbnails
  // of the connection fragility page rely on it (their axis name sits outside
  // the canvas on purpose).
  grid: { outerBoundsMode: 'none' as const },

  // Category axis: keep the baseline, drop the perpendicular gridlines.
  categoryAxis: {
    ...axisCommon,
    splitLine: { show: false }
  },
  valueAxis: {
    ...axisCommon,
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { show: true, lineStyle: { color: GRID, width: 1, type: 'solid' } }
  },
  logAxis: { ...axisCommon, axisLine: { show: false }, axisTick: { show: false } },
  timeAxis: { ...axisCommon },

  // Square markers everywhere; hairline-friendly line weight.
  line: { symbol: 'rect', symbolSize: 7, lineStyle: { width: 2 } },
  scatter: { symbol: 'rect', symbolSize: 8 },
  // Square bar corners (no lift, no rounding).
  bar: { itemStyle: { borderRadius: 0 } },

  legend: {
    textStyle: { color: INK, fontFamily: SANS, fontSize: 12 },
    // Small square swatches (handoff) — default ECharts markers are wide rects.
    icon: 'rect',
    itemWidth: 10,
    itemHeight: 10
  }
}

export default echartsTheme
