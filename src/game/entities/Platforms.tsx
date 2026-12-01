import { Outlines, RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useRef } from 'react'
import type { MovingPlatformData, PlatformData } from '../levels/types'
import { OUTLINE, toonGradient } from '../toon'

function PlatformVisual({
  size,
  color,
}: {
  size: PlatformData['size']
  color: string
}) {
  return (
    <RoundedBox
      args={size}
      radius={Math.min(0.16, size[1] * 0.2)}
      smoothness={2}
      castShadow={false}
      receiveShadow={false}
    >
      <meshToonMaterial color={color} gradientMap={toonGradient} />
      <Outlines thickness={4} color={OUTLINE} />
    </RoundedBox>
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
  }, 10)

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
