export type Vec3 = [number, number, number]

export type PlatformData = {
  id: string
  position: Vec3
  size: Vec3
  color: string
}

export type MovingPlatformData = {
  id: string
  position: Vec3
  size: Vec3
  color: string
  axis: 'x' | 'y' | 'z'
  amplitude: number
  speed: number
}

export type PickupData = {
  id: string
  position: Vec3
}

export type LevelData = {
  id: string
  spawn: Vec3
  fallY: number
  platforms: PlatformData[]
  movingPlatforms: MovingPlatformData[]
  stars: PickupData[]
  goal: { position: Vec3; yaw?: number }
  water: { center: [number, number]; size: [number, number] }
}
