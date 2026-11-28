import type { UnitSystem } from './types'

/** Length: meters ↔ display. Metric shows mm; imperial shows inches. */
export function formatLength(meters: number, units: UnitSystem, digits = 0): string {
  if (units === 'metric') {
    return `${(meters * 1000).toFixed(digits)} mm`
  }
  return `${(meters * 39.37007874).toFixed(digits)} in`
}

/** Force: Newtons ↔ display. Metric N; imperial lbf. */
export function formatForce(newtons: number, units: UnitSystem, digits = 0): string {
  if (units === 'metric') {
    return `${newtons.toFixed(digits)} N`
  }
  return `${(newtons * 0.224808943).toFixed(digits)} lbf`
}

/** Moment: Nm ↔ display. Metric Nm; imperial ft-lbs. */
export function formatMoment(newtonMeters: number, units: UnitSystem, digits = 1): string {
  if (units === 'metric') {
    return `${newtonMeters.toFixed(digits)} Nm`
  }
  return `${(newtonMeters * 0.737562149).toFixed(digits)} ft-lbs`
}

/** Angle always in degrees for classroom display. */
export function formatAngle(degrees: number, digits = 1): string {
  return `${degrees.toFixed(digits)}°`
}

export function unitLabels(units: UnitSystem): {
  length: string
  force: string
  moment: string
  angle: string
} {
  if (units === 'metric') {
    return { length: 'mm', force: 'N', moment: 'Nm', angle: 'deg' }
  }
  return { length: 'in', force: 'lbf', moment: 'ft-lbs', angle: 'deg' }
}
