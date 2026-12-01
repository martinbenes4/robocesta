import { Outlines } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'
import type { ReactNode } from 'react'
import { OUTLINE, toonGradient } from '../toon'

type ToonMeshProps = ThreeElements['mesh'] & {
  color: string
  emissive?: string
  emissiveIntensity?: number
  children?: ReactNode
}

export function ToonMesh({
  color,
  emissive,
  emissiveIntensity = 0.7,
  children,
  ...props
}: ToonMeshProps) {
  return (
    <mesh {...props} castShadow={false} receiveShadow={false}>
      {children}
      <meshToonMaterial
        color={color}
        gradientMap={toonGradient}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissive ? emissiveIntensity : 0}
      />
      <Outlines thickness={4} color={OUTLINE} />
    </mesh>
  )
}
