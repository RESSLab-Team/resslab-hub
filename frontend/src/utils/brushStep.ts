/**
 * Steps of the range brushes: the brush under the dashboard histograms
 * (`DistributionBrush`), the filter rail (`FilterInput`) and the axes of the
 * parallel chart. They share one rule, so the same column gives the same
 * values everywhere.
 *
 * Two steps:
 * - the fine step (`rangeStep`): a power of ten that gives about 200 steps
 *   across the range. A ratio from 0 to 1.5 gets 0.001, thousands of mm get 1.
 *   This is the resolution of the typed fields.
 * - the drag step (`dragStep`): the fine step times 1, 2 or 5 (times a power
 *   of ten), so one step is at least one pixel. A drag can't stop on 0.33 if
 *   one pixel is 0.0045 wide, it can if the steps are 0.005.
 */

/** About how many steps the fine step gives across the range. */
const STEPS_PER_RANGE = 200

/**
 * The fine step for a range: a power of ten giving about 200 steps across it.
 * A range of 0 (one value), a negative or not finite one gives 1. `integer`
 * (every value is a whole number, like a year) never goes under 1.
 */
export function rangeStep(lo: number, hi: number, integer = false): number {
  const span = hi - lo
  let step = 1
  if (Number.isFinite(span) && span > 0) {
    // `Number('1e-3')` is exactly 0.001, `10 ** -3` is not always exact.
    step = Number(`1e${Math.floor(Math.log10(span / STEPS_PER_RANGE))}`)
  }
  return integer ? Math.max(1, step) : step
}

/** How many decimals a step has: 0.005 has 3, 0.1 has 1, 20 has 0. */
export function stepDecimals(step: number): number {
  if (!Number.isFinite(step) || step <= 0) return 0
  for (let decimals = 0; decimals < 15; decimals++) {
    const scaled = step * 10 ** decimals
    if (Math.abs(scaled - Math.round(scaled)) < 1e-9 * scaled) return decimals
  }
  return 15
}

/**
 * Remove float noise from a computed value: 0.1 + 0.2 gives
 * 0.30000000000000004, this gives 0.3. 12 significant digits are far more
 * than any measure in the data.
 */
export function cleanNumber(value: number): number {
  return Number.isFinite(value) ? Number(value.toPrecision(12)) : value
}

/** The nearest multiple of `step`, written with the step's own decimals. */
export function snapToStep(value: number, step: number): number {
  return Number((Math.round(value / step) * step).toFixed(stepDecimals(step)))
}

// A value already on the grid can divide to 2.9999999999999996 (0.3 / 0.1):
// without this margin, floor would put it one step lower.
const GRID_MARGIN = 1e-9

/** The largest multiple of `step` that is not above `value`. */
export function floorToStep(value: number, step: number): number {
  return Number((Math.floor(value / step + GRID_MARGIN) * step).toFixed(stepDecimals(step)))
}

/** The smallest multiple of `step` that is not below `value`. */
export function ceilToStep(value: number, step: number): number {
  return Number((Math.ceil(value / step - GRID_MARGIN) * step).toFixed(stepDecimals(step)))
}

/**
 * The step of a drag: the smallest of `step` times 1, 2, 5, 10, 20, 50... that
 * is at least `valuePerPixel` wide. So every position the drag can stop on is
 * at least one pixel from the next one, and is a round number.
 */
export function dragStep(step: number, valuePerPixel: number): number {
  if (!Number.isFinite(valuePerPixel) || valuePerPixel <= step) return step
  for (let scale = 1; scale < 1e15; scale *= 10) {
    for (const factor of [1, 2, 5]) {
      const candidate = cleanNumber(step * scale * factor)
      if (candidate >= valuePerPixel) return candidate
    }
  }
  return step
}
