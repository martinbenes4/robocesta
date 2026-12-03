export const DROWN_FLOAT = 1.25
export const DROWN_SINK = 1.55
export const DROWN_BUBBLES = 1.35
export const DROWN_TOTAL = DROWN_FLOAT + DROWN_SINK + DROWN_BUBBLES

export const SURFACE_Y = -1.4

export const drown = {
  active: false,
  age: 0,
  x: 0,
  y: -1.2,
  z: 0,
}

export function resetDrown() {
  drown.active = false
  drown.age = 0
}
