import type { LevelData, MovingPlatformData, PickupData, PlatformData, Vec3 } from './types'

export const LOW = 1.6
export const HIGH = 5.8

const DECK = 0.56

export function slab(
  id: string,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  top: number,
  color: string,
  height = 1,
): PlatformData {
  return {
    id,
    position: [(x0 + x1) / 2, top - height / 2, (z0 + z1) / 2],
    size: [x1 - x0, height, z1 - z0],
    color,
  }
}

/** Plošina kmitá uvnitř mezery a o 12 cm se nedotkne krajů. */
export function shuttle(
  id: string,
  axis: 'x' | 'z',
  along0: number,
  along1: number,
  cross0: number,
  cross1: number,
  top: number,
  color: string,
  speed: number,
): MovingPlatformData {
  const a0 = Math.min(along0, along1)
  const a1 = Math.max(along0, along1)
  const span = a1 - a0
  const length = Math.min(3.1, span * 0.46)
  const amplitude = (span - length) / 2 - 0.12
  const cross = (cross0 + cross1) / 2
  const crossSize = Math.abs(cross1 - cross0)
  const center = (a0 + a1) / 2
  const y = top - DECK / 2
  if (axis === 'x') {
    return { id, position: [center, y, cross], size: [length, DECK, crossSize], color, axis, amplitude, speed }
  }
  return { id, position: [cross, y, center], size: [crossSize, DECK, length], color, axis, amplitude, speed }
}

/** Výtah jezdí svisle mezi horní hranou dolního a horního patra. */
export function lift(
  id: string,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  lowTop: number,
  highTop: number,
  color: string,
  speed: number,
): MovingPlatformData {
  const lowCenter = lowTop - DECK / 2
  const highCenter = highTop - DECK / 2
  return {
    id,
    position: [(x0 + x1) / 2, (lowCenter + highCenter) / 2, (z0 + z1) / 2],
    size: [Math.abs(x1 - x0), DECK, Math.abs(z1 - z0)],
    color,
    axis: 'y',
    amplitude: (highCenter - lowCenter) / 2,
    speed,
  }
}

export function goalAt(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  top: number,
  end: 'x+' | 'x-' | 'z+' | 'z-',
): LevelData['goal'] {
  const mx = (x0 + x1) / 2
  const mz = (z0 + z1) / 2
  if (end === 'x+') return { position: [x1 - 0.9, top, mz] }
  if (end === 'x-') return { position: [x0 + 0.9, top, mz], yaw: Math.PI }
  if (end === 'z+') return { position: [mx, top, z1 - 0.9], yaw: Math.PI / 2 }
  return { position: [mx, top, z0 + 0.9], yaw: -Math.PI / 2 }
}

export function course(
  id: string,
  platforms: PlatformData[],
  movingPlatforms: MovingPlatformData[],
  stars: PickupData[],
  goal: LevelData['goal'],
): LevelData {
  return {
    id,
    spawn: [0, 2.2, 0],
    fallY: -1.15,
    platforms,
    movingPlatforms,
    stars,
    goal,
    water: lake([...platforms, ...movingPlatforms]),
  }
}

function lake(parts: Array<{ position: Vec3; size: Vec3; amplitude?: number; axis?: 'x' | 'y' | 'z' }>) {
  let minX = Infinity
  let maxX = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  for (const part of parts) {
    const padX = part.axis === 'x' ? (part.amplitude ?? 0) : 0
    const padZ = part.axis === 'z' ? (part.amplitude ?? 0) : 0
    minX = Math.min(minX, part.position[0] - part.size[0] / 2 - padX)
    maxX = Math.max(maxX, part.position[0] + part.size[0] / 2 + padX)
    minZ = Math.min(minZ, part.position[2] - part.size[2] / 2 - padZ)
    maxZ = Math.max(maxZ, part.position[2] + part.size[2] / 2 + padZ)
  }
  const margin = 16
  minX -= margin
  maxX += margin
  minZ -= margin
  maxZ += margin
  return {
    center: [(minX + maxX) / 2, (minZ + maxZ) / 2] as [number, number],
    size: [maxX - minX, maxZ - minZ] as [number, number],
  }
}
