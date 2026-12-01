import { level1 } from './levels/level1'
import { Goal } from './entities/Goal'
import { MovingPlatform, Platform } from './entities/Platforms'
import { Star } from './entities/Star'
import { ToonMesh } from './entities/ToonMesh'

const trees: Array<[number, number, number]> = [
  [-3.2, 0.5, -4.4],
  [2.4, 0.5, 4.6],
  [22, 1.6, -4.2],
  [36, 1.6, 4.3],
]

const clouds: Array<[number, number, number, number]> = [
  [-6, 8.5, -6, 1],
  [8, 9.2, 7, 1.3],
  [24, 8.2, -8, 1.1],
  [40, 9.4, 6, 1.4],
]

export function Level() {
  return (
    <group>
      {level1.platforms.map((platform) => (
        <Platform key={platform.id} {...platform} />
      ))}
      {level1.movingPlatforms.map((platform) => (
        <MovingPlatform key={platform.id} {...platform} />
      ))}
      {level1.stars.map((star) => (
        <Star key={star.id} {...star} />
      ))}
      <Goal position={level1.goal.position} />
      {trees.map((position) => (
        <Tree key={position.join(':')} position={position} />
      ))}
      {clouds.map((cloud) => (
        <Cloud
          key={cloud.join(':')}
          position={[cloud[0], cloud[1], cloud[2]]}
          scale={cloud[3]}
        />
      ))}
    </group>
  )
}

function Tree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <ToonMesh position={[0, 0.45, 0]} color="#8a5a32">
        <cylinderGeometry args={[0.12, 0.16, 0.9, 6]} />
      </ToonMesh>
      <ToonMesh position={[0, 1.2, 0]} color="#3faf55">
        <coneGeometry args={[0.62, 1, 7]} />
      </ToonMesh>
      <ToonMesh position={[0, 1.75, 0]} color="#57c96a">
        <coneGeometry args={[0.46, 0.85, 7]} />
      </ToonMesh>
    </group>
  )
}

function Cloud({
  position,
  scale,
}: {
  position: [number, number, number]
  scale: number
}) {
  return (
    <group position={position} scale={scale}>
      <ToonMesh color="#ffffff">
        <sphereGeometry args={[0.7, 10, 8]} />
      </ToonMesh>
      <ToonMesh position={[0.7, 0.1, 0.1]} color="#ffffff">
        <sphereGeometry args={[0.5, 10, 8]} />
      </ToonMesh>
      <ToonMesh position={[-0.65, 0.05, 0.15]} color="#ffffff">
        <sphereGeometry args={[0.42, 10, 8]} />
      </ToonMesh>
    </group>
  )
}
