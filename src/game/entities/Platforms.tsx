import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useRef } from 'react'
import type { MovingPlatformData, PlatformData } from '../levels/types'
import { ToonMesh } from './ToonMesh'

const STEEL = '#2c343f'
const HAZARD = '#c9922e'

function PlatformVisual({
  size,
  color,
}: {
  size: PlatformData['size']
  color: string
}) {
  const [w, h, d] = size
  const top = h / 2
  const plate = 0.08
  const cap = 0.32

  return (
    <group>
      <ToonMesh position={[0, -plate / 2, 0]} color={STEEL}>
        <boxGeometry args={[w - 0.08, h - plate, d - 0.22]} />
      </ToonMesh>
      <ToonMesh position={[0, top - plate / 2, 0]} color={color}>
        <boxGeometry args={[w - cap * 2, plate, d]} />
      </ToonMesh>
      {([-1, 1] as const).map((end) => (
        <ToonMesh
          key={end}
          position={[end * (w / 2 - cap / 2), top - plate / 2, 0]}
          color={HAZARD}
          outline={2}
        >
          <boxGeometry args={[cap, plate, d]} />
        </ToonMesh>
      ))}
      {([-1, 1] as const).map((side) => (
        <ToonMesh
          key={side}
          position={[0, -h / 2 - 0.05, side * d * 0.22]}
          color="#232a33"
          outline={2}
        >
          <boxGeometry args={[w * 0.86, 0.1, 0.1]} />
        </ToonMesh>
      ))}
    </group>
  )
}

export function Platform({ position, size, color }: PlatformData) {
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={position}
      friction={1}
      restitution={0}
    >
      <CuboidCollider args={[size[0] / 2, size[1] / 2, size[2] / 2]} />
      <PlatformVisual size={size} color={color} />
    </RigidBody>
  )
}

export function MovingPlatform({
  position,
  size,
  color,
  axis,
  amplitude,
  speed,
}: MovingPlatformData) {
  const body = useRef<RapierRigidBody>(null)

  useFrame(({ clock }) => {
    const rigidBody = body.current
    if (!rigidBody) return
    const offset = Math.sin(clock.elapsedTime * speed) * amplitude
    rigidBody.setNextKinematicTranslation({
      x: position[0] + (axis === 'x' ? offset : 0),
      y: position[1] + (axis === 'y' ? offset : 0),
      z: position[2] + (axis === 'z' ? offset : 0),
    })
  })

  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders={false}
      position={position}
      friction={1}
      restitution={0}
    >
      <CuboidCollider args={[size[0] / 2, size[1] / 2, size[2] / 2]} />
      <PlatformVisual size={size} color={color} />
    </RigidBody>
  )
}
