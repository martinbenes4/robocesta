import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useRef } from 'react'
import type { MovingPlatformData, PlatformData } from '../levels/types'
import { ToonMesh } from './ToonMesh'

const STEEL = '#2c343f'
const RAIL = '#1b2129'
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
  const posts = Math.max(2, Math.round(w / 2.8))
  const span = w * 0.9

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
        <group key={side} position={[0, top, side * (d / 2 + 0.04)]}>
          {Array.from({ length: posts }, (_, index) => {
            const x = posts === 1 ? 0 : -span / 2 + (span * index) / (posts - 1)
            return (
              <ToonMesh key={index} position={[x, 0.16, 0]} color={RAIL} outline={1.8}>
                <boxGeometry args={[0.06, 0.32, 0.06]} />
              </ToonMesh>
            )
          })}
          <ToonMesh position={[0, 0.34, 0]} color={RAIL} outline={2}>
            <boxGeometry args={[span, 0.05, 0.05]} />
          </ToonMesh>
        </group>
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
