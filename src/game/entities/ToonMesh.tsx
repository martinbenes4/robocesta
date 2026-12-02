import { Outlines } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'
import type { ReactNode } from 'react'
import { OUTLINE, toonGradient } from '../toon'

type ToonMeshProps = ThreeElements['mesh'] & {
  color: string
  emissive?: string
  emissiveIntensity?: number
  outline?: number
  opacity?: number
  side?: 0 | 1 | 2
  children?: ReactNode
}

export function ToonMesh({
  color,
  emissive,
  emissiveIntensity = 0.7,
  outline = 3,
  opacity = 1,
  side = 0 as 0 | 1 | 2,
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
        transparent={opacity < 1}
        opacity={opacity}
        depthWrite={opacity >= 1}
        side={side}
      />
      {outline > 0 ? <Outlines thickness={outline} color={OUTLINE} /> : null}
    </mesh>
  )
}
