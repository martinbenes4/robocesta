import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, PlaneGeometry, ShaderMaterial, Vector3, type Group, type Mesh } from 'three'
import { level1 } from './levels/level1'
import { Goal } from './entities/Goal'
import { MovingPlatform, Platform } from './entities/Platforms'
import { Star } from './entities/Star'
import { Predators } from './entities/Predators'
import { ToonMesh } from './entities/ToonMesh'

const SURFACE = -1.4
const SWIM_Y = -1.62

const pylons: Array<[number, number]> = [
  [-2, -7.7],
  [8, 7.7],
  [23, -7.9],
  [36, 7.6],
]

const fish = [
  { z: -4.7, speed: 1.55, phase: 0.4, period: 8.2, color: '#d5dee6', scale: 1, side: true },
  { z: 4.1, speed: -1.2, phase: 2.4, period: 10.5, color: '#d07a3a', scale: 1.15, side: true },
  { z: -1.35, speed: 0.9, phase: 1.3, period: 9.4, color: '#9aafbc', scale: 0.82, side: false },
  { z: 1.7, speed: -1.65, phase: 4.1, period: 12.6, color: '#c5d0d8', scale: 0.7, side: false },
] as const

function inOpenWater(x: number) {
  return x < -5.2 || (x > 13.7 && x < 16.5) || x > 41.4
}

export function Level() {
  return (
    <group>
      <Yard />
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
    </group>
  )
}

function Yard() {
  return (
    <group>
      <mesh position={[18, -2.2, 0]} castShadow={false} receiveShadow={false}>
        <boxGeometry args={[76, 0.5, 20]} />
        <meshBasicMaterial color="#10161a" />
      </mesh>
      <Current />
      {([-1, 1] as const).map((side) => (
        <ToonMesh key={side} position={[18, -1.58, side * 8.7]} color="#4c564e">
          <boxGeometry args={[72, 1.05, 3.4]} />
        </ToonMesh>
      ))}
      {pylons.map(([x, z]) => (
        <Pylon key={`${x}:${z}`} x={x} z={z} />
      ))}
      <PipeRack position={[6, -1.05, -8.8]} />
      <PipeRack position={[30, -1.05, 8.8]} />
      <Crane />
      <FishSchool />
      <Predators />
    </group>
  )
}

const riverVertex = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;

  void main() {
    float x = position.x;
    float z = position.z;
    float h =
      sin(x * 0.31 - uTime * 1.35) * 0.07 +
      sin(x * 0.68 - uTime * 1.9 + z * 0.22) * 0.03 +
      sin(x * 1.35 - uTime * 2.6 + z * 0.55) * 0.012;
    float dx =
      cos(x * 0.31 - uTime * 1.35) * 0.31 * 0.07 +
      cos(x * 0.68 - uTime * 1.9 + z * 0.22) * 0.68 * 0.03 +
      cos(x * 1.35 - uTime * 2.6 + z * 0.55) * 1.35 * 0.012;
    float dz =
      cos(x * 0.68 - uTime * 1.9 + z * 0.22) * 0.22 * 0.03 +
      cos(x * 1.35 - uTime * 2.6 + z * 0.55) * 0.55 * 0.012;
    vec3 pos = vec3(x, position.y + h, z);
    vec4 world = modelMatrix * vec4(pos, 1.0);
    vWorld = world.xyz;
    vHeight = h;
    vNormal = normalize(mat3(modelMatrix) * vec3(-dx, 1.0, -dz));
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const riverFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCamera;
  uniform vec3 uLight;
  uniform vec3 uSky;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uBed;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec2 flow = vWorld.xz;
    flow.x -= uTime * 2.15;
    float nA = noise(flow * 0.55);
    float nB = noise(flow * 1.7 + 8.0);
    float nC = noise(vec2(flow.x * 0.85, flow.y * 4.8));
    vec3 ripple = vec3((nA - 0.5) * 0.55, 0.0, (nB - 0.5) * 0.4);
    vec3 N = normalize(vNormal + ripple);
    vec3 V = normalize(uCamera - vWorld);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 4.0);
    vec3 H = normalize(uLight + V);
    float sun = pow(max(dot(N, H), 0.0), 260.0);
    float sheen = pow(max(dot(N, H), 0.0), 48.0);
    vec3 refr = mix(uDeep, uShallow, clamp(0.25 + nA * 0.55, 0.0, 1.0));
    refr = mix(refr, uBed, pow(ndv, 1.6) * 0.28);
    vec3 col = mix(refr, uSky, fresnel * 0.8);
    col += vec3(1.0, 0.96, 0.88) * (sun * 1.05 + sheen * 0.18);
    float crest = smoothstep(0.04, 0.085, vHeight);
    float foam = max(crest * smoothstep(0.55, 0.82, nC), smoothstep(0.78, 0.93, nC) * 0.28);
    col = mix(col, vec3(0.78, 0.9, 0.88), foam);
    float fog = smoothstep(18.0, 60.0, distance(uCamera, vWorld));
    col = mix(col, uSky, fog);
    float alpha = mix(0.58, 0.92, fresnel);
    alpha = mix(alpha, 0.9, foam);
    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function Current() {
  const geometry = useMemo(() => {
    const geo = new PlaneGeometry(74, 12.6, 80, 18)
    geo.rotateX(-Math.PI / 2)
    return geo
  }, [])
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uCamera: { value: new Vector3() },
          uLight: { value: new Vector3(8, 18, 6).normalize() },
          uSky: { value: new Color('#8ea4b6') },
          uDeep: { value: new Color('#042f38') },
          uShallow: { value: new Color('#1a8d84') },
          uBed: { value: new Color('#3d4638') },
        },
        vertexShader: riverVertex,
        fragmentShader: riverFragment,
      }),
    [],
  )

  const shader = useRef(material)

  useEffect(() => {
    return () => {
      geometry.dispose()
      material.dispose()
    }
  }, [geometry, material])

  useFrame(({ clock, camera }) => {
    const mat = shader.current
    mat.uniforms.uTime.value = clock.elapsedTime
    mat.uniforms.uCamera.value.copy(camera.position)
  })

  return (
    <mesh
      position={[18, SURFACE, 0]}
      geometry={geometry}
      material={material}
      castShadow={false}
      receiveShadow={false}
    />
  )
}

function FishSchool() {
  const bodies = useRef<Array<Group | null>>([])
  const rings = useRef<Array<Mesh | null>>([])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const span = 56
    for (let i = 0; i < fish.length; i += 1) {
      const spec = fish[i]
      const body = bodies.current[i]
      const ring = rings.current[i]
      if (!body) continue
      const along = t * spec.speed + spec.phase * 7
      const x = -8 + (((along % span) + span) % span)
      const cycle = ((t + spec.phase) % spec.period + spec.period) % spec.period
      const window = 0.8
      const jumping = cycle > spec.period - window && (spec.side || inOpenWater(x))
      const jumpP = jumping ? (cycle - (spec.period - window)) / window : 0
      const arc = jumping ? Math.sin(jumpP * Math.PI) : 0
      const bob = Math.sin(t * 2.2 + spec.phase) * 0.05
      body.position.set(x, SWIM_Y + bob + arc * 1.25, spec.z)
      body.rotation.set(0, spec.speed > 0 ? 0 : Math.PI, arc === 0 ? 0 : Math.cos(jumpP * Math.PI) * 0.85 * Math.sign(spec.speed))
      if (ring) {
        const splash = jumping && (jumpP < 0.22 || jumpP > 0.78)
        ring.visible = splash
        ring.position.set(x, SURFACE + 0.03, spec.z)
        const grow = jumpP < 0.5 ? jumpP : 1 - jumpP
        ring.scale.setScalar(0.35 + grow * 3.2)
      }
    }
  })

  return (
    <group>
      {fish.map((spec, index) => (
        <group key={spec.phase} ref={(node) => { bodies.current[index] = node }} scale={spec.scale}>
          <ToonMesh scale={[1.2, 0.42, 0.3]} color={spec.color} outline={1.6}>
            <sphereGeometry args={[0.26, 10, 8]} />
          </ToonMesh>
          <ToonMesh position={[-0.3, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} color={spec.color} outline={1.3}>
            <coneGeometry args={[0.13, 0.22, 6]} />
          </ToonMesh>
          <ToonMesh position={[0.16, 0.05, 0.09]} color="#1a1e24" outline={1}>
            <sphereGeometry args={[0.03, 6, 6]} />
          </ToonMesh>
        </group>
      ))}
      {fish.map((spec) => (
        <ToonMesh
          key={`ring-${spec.phase}`}
          ref={(node) => { rings.current[fish.indexOf(spec)] = node }}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
          color="#d5fffb"
          opacity={0.85}
          outline={1.2}
        >
          <ringGeometry args={[0.12, 0.2, 14]} />
        </ToonMesh>
      ))}
    </group>
  )
}

function Pylon({ x, z }: { x: number; z: number }) {
  const lean = z > 0 ? -1 : 1
  return (
    <group position={[x, -1.05, z]}>
      <ToonMesh position={[0, 2.5, 0]} color="#343d49">
        <boxGeometry args={[0.28, 5, 0.28]} />
      </ToonMesh>
      <ToonMesh position={[0.5 * lean, 4.9, 0]} color="#242b34">
        <boxGeometry args={[1.15, 0.08, 0.08]} />
      </ToonMesh>
      <ToonMesh
        position={[0.95 * lean, 4.75, 0]}
        color="#141820"
        emissive="#ffb020"
        emissiveIntensity={0.75}
        outline={1.5}
      >
        <boxGeometry args={[0.22, 0.12, 0.16]} />
      </ToonMesh>
    </group>
  )
}

function PipeRack({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {[0, 0.32, 0.64].map((y) => (
        <ToonMesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]} color="#5a6572" outline={2}>
          <cylinderGeometry args={[0.12, 0.12, 3.4, 8]} />
        </ToonMesh>
      ))}
      {[-1.4, 1.4].map((x) => (
        <ToonMesh key={x} position={[x, 0.4, 0]} color="#2e3642" outline={2}>
          <boxGeometry args={[0.12, 1.1, 0.7]} />
        </ToonMesh>
      ))}
    </group>
  )
}

function Crane() {
  return (
    <group position={[44.5, 0, 0]}>
      {([-1, 1] as const).map((side) => (
        <ToonMesh key={side} position={[0, 1.45, side * 8.3]} color="#3a434e">
          <boxGeometry args={[0.4, 5.5, 0.4]} />
        </ToonMesh>
      ))}
      <ToonMesh position={[0, 4.1, 0]} color="#4a5562">
        <boxGeometry args={[0.7, 0.35, 17]} />
      </ToonMesh>
      <ToonMesh position={[0, 3.6, 1.2]} color="#232a33" outline={2}>
        <boxGeometry args={[0.2, 0.7, 0.2]} />
      </ToonMesh>
      <ToonMesh position={[0, 2.4, 1.2]} color="#8a939e" outline={1.8}>
        <boxGeometry args={[0.55, 0.16, 0.55]} />
      </ToonMesh>
    </group>
  )
}
