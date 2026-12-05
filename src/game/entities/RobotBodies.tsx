import { useFrame } from '@react-three/fiber'
import { useRef, type ReactNode } from 'react'
import type { Group } from 'three'
import { robotBodyRef } from '../robotBody'
import { ToonMesh } from './ToonMesh'

const HULL = '#f3f6f8'
const PANEL = '#d5dee6'
const EDGE = '#b7c2cc'
const JOINT = '#3a4450'
const SPIDER_SHELL = '#2a3138'
const SPIDER_PLATE = '#3e4852'
const SPIDER_DARK = '#1a2026'
const SPIDER_BEAM = '#343d46'

function paceNow() {
  const velocity = robotBodyRef.current?.linvel()
  if (!velocity) return 0
  return Math.min(Math.hypot(velocity.x, velocity.z), 8)
}

export function HumanChest() {
  return (
    <group>
      <ToonMesh position={[0, -0.04, 0]} color={EDGE}>
        <boxGeometry args={[0.34, 0.12, 0.26]} />
      </ToonMesh>
      <ToonMesh position={[0, 0.1, 0]} color={HULL}>
        <boxGeometry args={[0.38, 0.32, 0.28]} />
      </ToonMesh>
      <ToonMesh position={[0.02, 0.12, 0.145]} color={PANEL} outline={1.2}>
        <boxGeometry args={[0.22, 0.16, 0.02]} />
      </ToonMesh>
      <ToonMesh position={[0, 0.28, 0]} color={PANEL}>
        <boxGeometry args={[0.42, 0.07, 0.3]} />
      </ToonMesh>
      {([-1, 1] as const).map((side) => (
        <ToonMesh key={side} position={[0.02, 0.24, 0.18 * side]} color={JOINT} outline={1.3}>
          <sphereGeometry args={[0.07, 8, 8]} />
        </ToonMesh>
      ))}
      <ToonMesh position={[0.17, 0.12, 0]} color="#141820" emissive="#ffb020" emissiveIntensity={0.85} outline={1.2}>
        <boxGeometry args={[0.03, 0.03, 0.03]} />
      </ToonMesh>
      <ToonMesh position={[-0.18, 0.08, 0]} color={EDGE}>
        <boxGeometry args={[0.08, 0.18, 0.2]} />
      </ToonMesh>
    </group>
  )
}

function HumanLeg({ side }: { side: 1 | -1 }) {
  const hip = useRef<Group>(null)
  const knee = useRef<Group>(null)
  const ankle = useRef<Group>(null)
  const phase = side === 1 ? 0 : Math.PI
  useFrame(({ clock }, dt) => {
    const pace = paceNow()
    const moving = pace > 0.35
    const step = moving ? clock.elapsedTime * (7.2 + pace * 0.35) + phase : phase
    const stride = moving ? Math.min(0.62, 0.18 + pace * 0.06) : 0
    const forward = Math.sin(step)
    const lift = Math.max(0, forward)
    if (!hip.current || !knee.current || !ankle.current) return
    if (moving) {
      hip.current.rotation.z = forward * stride
      knee.current.rotation.z = -0.18 - lift * 1.05
      ankle.current.rotation.z = 0.12 + lift * 0.35
      return
    }
    const settle = 1 - Math.exp(-8 * Math.min(dt, 0.05))
    hip.current.rotation.z += (0 - hip.current.rotation.z) * settle
    knee.current.rotation.z += (-0.12 - knee.current.rotation.z) * settle
    ankle.current.rotation.z += (0.08 - ankle.current.rotation.z) * settle
  })
  return (
    <group position={[0.02, -0.12, 0.12 * side]}>
      <ToonMesh color={JOINT} outline={1.3}>
        <sphereGeometry args={[0.06, 8, 8]} />
      </ToonMesh>
      <group ref={hip}>
        <ToonMesh position={[0.01, -0.12, 0]} color={HULL}>
          <cylinderGeometry args={[0.055, 0.046, 0.22, 8]} />
        </ToonMesh>
        <ToonMesh position={[0.045, -0.08, 0]} color={PANEL} outline={1.1}>
          <boxGeometry args={[0.02, 0.12, 0.07]} />
        </ToonMesh>
        <group ref={knee} position={[0.01, -0.23, 0]}>
          <ToonMesh color={JOINT} outline={1.2}>
            <sphereGeometry args={[0.048, 8, 8]} />
          </ToonMesh>
          <ToonMesh position={[0.03, 0, 0]} color={EDGE} outline={1}>
            <boxGeometry args={[0.04, 0.05, 0.07]} />
          </ToonMesh>
          <ToonMesh position={[0.01, -0.13, 0]} color={PANEL}>
            <cylinderGeometry args={[0.038, 0.032, 0.22, 8]} />
          </ToonMesh>
          <group ref={ankle} position={[0.01, -0.25, 0]}>
            <ToonMesh color={JOINT} outline={1.1}>
              <sphereGeometry args={[0.032, 8, 8]} />
            </ToonMesh>
            <ToonMesh name="sole" position={[0.06, -0.02, 0]} color={EDGE} outline={1.2}>
              <boxGeometry args={[0.16, 0.045, 0.08]} />
            </ToonMesh>
            <ToonMesh position={[0.13, -0.005, 0]} color={PANEL} outline={1}>
              <boxGeometry args={[0.05, 0.03, 0.07]} />
            </ToonMesh>
          </group>
        </group>
      </group>
    </group>
  )
}

export function HumanLegs() {
  return (
    <group>
      <HumanLeg side={1} />
      <HumanLeg side={-1} />
    </group>
  )
}

function SpiderScale({ children }: { children: ReactNode }) {
  return (
    <group position={[0, -1.5, 0]} scale={1.5}>
      <group position={[0, 0.72, 0]}>{children}</group>
    </group>
  )
}

export function SpiderBody() {
  return (
    <SpiderScale>
    <group position={[0, -0.04, 0]}>
      <ToonMesh position={[0, 0.02, 0]} color={SPIDER_SHELL}>
        <boxGeometry args={[0.64, 0.16, 0.4]} />
      </ToonMesh>
      <ToonMesh position={[0, 0.11, 0]} color={SPIDER_PLATE} outline={1.2}>
        <boxGeometry args={[0.44, 0.05, 0.28]} />
      </ToonMesh>
      <ToonMesh position={[-0.3, 0.03, 0]} color={SPIDER_DARK}>
        <boxGeometry args={[0.2, 0.16, 0.28]} />
      </ToonMesh>
      <ToonMesh position={[-0.3, 0.13, 0]} color="#141820" emissive="#ffb020" emissiveIntensity={0.85} outline={1.1}>
        <boxGeometry args={[0.05, 0.03, 0.05]} />
      </ToonMesh>
      <ToonMesh position={[0.34, 0.04, 0]} color={SPIDER_SHELL}>
        <boxGeometry args={[0.2, 0.13, 0.24]} />
      </ToonMesh>
      <ToonMesh position={[0.45, 0.05, 0]} color="#062028" emissive="#3de7ff" emissiveIntensity={1.05} outline={1.2}>
        <boxGeometry args={[0.03, 0.045, 0.15]} />
      </ToonMesh>
      <ToonMesh position={[0, -0.08, 0]} color={SPIDER_DARK} outline={1.2}>
        <boxGeometry args={[0.52, 0.04, 0.32]} />
      </ToonMesh>
    </group>
    </SpiderScale>
  )
}

const SPIDER_ANGLES = [0.42, 0.95, 2.15, 2.72]

function SpiderLeg({ angle, offset }: { angle: number; offset: number }) {
  const coxa = useRef<Group>(null)
  const femur = useRef<Group>(null)
  const tibia = useRef<Group>(null)
  const cycle = useRef(offset)
  const reach = useRef(0)
  useFrame((_, dt) => {
    const pace = paceNow()
    const frame = Math.min(dt, 0.05)
    const moving = pace > 0.3
    reach.current += ((moving ? 1 : 0) - reach.current) * (1 - Math.exp(-6 * frame))
    cycle.current += frame * (1.5 + pace * 0.28)
    const wrapped = ((cycle.current % 1) + 1) % 1
    const swinging = wrapped < 0.42
    const along = swinging ? wrapped / 0.42 : (wrapped - 0.42) / 0.58
    const sweep = (swinging ? -0.42 + along * 0.84 : 0.42 - along * 0.84) * reach.current
    const lift = (swinging ? Math.sin(along * Math.PI) * 0.62 : 0.04) * reach.current
    const bend = 0.72 + (swinging ? Math.sin(along * Math.PI) * 0.48 : 0.08) * Math.max(reach.current, 0.35)
    if (coxa.current) coxa.current.rotation.y = sweep
    if (femur.current) femur.current.rotation.z = -0.55 - lift
    if (tibia.current) tibia.current.rotation.z = bend
  })
  const x = Math.cos(angle) * 0.2
  const z = Math.sin(angle) * 0.2
  return (
    <group position={[x, -0.04, z]} rotation={[0, -angle, 0]}>
      <ToonMesh color={SPIDER_DARK} outline={1.1}>
        <boxGeometry args={[0.07, 0.06, 0.07]} />
      </ToonMesh>
      <group ref={coxa}>
        <ToonMesh position={[0.08, 0, 0]} color={SPIDER_BEAM} outline={1.1}>
          <boxGeometry args={[0.14, 0.045, 0.045]} />
        </ToonMesh>
        <group ref={femur} position={[0.15, 0, 0]}>
          <ToonMesh color={SPIDER_DARK} outline={1}>
            <cylinderGeometry args={[0.032, 0.032, 0.04, 8]} />
          </ToonMesh>
          <ToonMesh position={[0.11, 0, 0]} color={SPIDER_SHELL}>
            <boxGeometry args={[0.2, 0.04, 0.04]} />
          </ToonMesh>
          <ToonMesh position={[0.11, 0.028, 0]} rotation={[0, 0, Math.PI / 2]} color={SPIDER_DARK} outline={0.8}>
            <cylinderGeometry args={[0.01, 0.01, 0.16, 6]} />
          </ToonMesh>
          <group ref={tibia} position={[0.21, 0, 0]}>
            <ToonMesh rotation={[Math.PI / 2, 0, 0]} color={SPIDER_BEAM} outline={0.9}>
              <cylinderGeometry args={[0.028, 0.028, 0.04, 8]} />
            </ToonMesh>
            <ToonMesh position={[0.1, -0.03, 0]} color={SPIDER_PLATE}>
              <boxGeometry args={[0.18, 0.032, 0.032]} />
            </ToonMesh>
            <ToonMesh name="sole" position={[0.2, -0.07, 0]} color={SPIDER_DARK} outline={1.1}>
              <boxGeometry args={[0.09, 0.025, 0.07]} />
            </ToonMesh>
          </group>
        </group>
      </group>
    </group>
  )
}

export function SpiderLegs() {
  const legs = SPIDER_ANGLES.flatMap((angle, index) => [
    { angle, offset: index % 2 === 0 ? 0 : 0.5 },
    { angle: -angle, offset: index % 2 === 0 ? 0.5 : 0 },
  ])
  return (
    <SpiderScale>
      {legs.map((leg) => (
        <SpiderLeg key={`${leg.angle}:${leg.offset}`} angle={leg.angle} offset={leg.offset} />
      ))}
    </SpiderScale>
  )
}
