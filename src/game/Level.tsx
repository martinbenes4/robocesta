import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, PlaneGeometry, ShaderMaterial, Vector2, Vector3, type Group, type Mesh } from 'three'
import { level1 } from './levels/level1'
import { fishWakes, passerWake, splash } from './waterWakes'
import { Goal } from './entities/Goal'
import { MovingPlatform, Platform } from './entities/Platforms'
import { Star } from './entities/Star'
import { Passers } from './entities/Passers'
import { Predators } from './entities/Predators'
import { ToonMesh } from './entities/ToonMesh'

const SURFACE = -1.4
const SWIM_Y = -1.62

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
      <RiverBed />
      <Current />
      <FishSchool />
      <Passers />
      <Predators />
    </group>
  )
}

const riverVertex = /* glsl */ `
  uniform float uTime;
  uniform vec2 uWakes[5];
  uniform float uWakeOn[5];
  uniform vec2 uSplashPos;
  uniform float uSplashTime;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;
  varying float vRipple;

  vec3 wake(vec2 p, vec2 c, float on) {
    if (on < 0.5) return vec3(0.0);
    vec2 delta = p - c;
    float dist = length(delta);
    vec2 dir = delta / max(dist, 0.001);
    float mask = exp(-dist * 1.55) * smoothstep(2.2, 0.08, dist);
    float wave = sin(dist * 16.0 - uTime * 3.2);
    float slope = cos(dist * 16.0 - uTime * 3.2) * 16.0 * mask * 0.028;
    return vec3(wave * mask * 0.028, dir.x * slope, dir.y * slope);
  }

  vec3 splashRings(vec2 p) {
    float age = uTime - uSplashTime;
    if (age < 0.0 || age > 5.5) return vec3(0.0);
    vec2 delta = p - uSplashPos;
    float dist = length(delta);
    vec2 dir = delta / max(dist, 0.001);
    float h = 0.0;
    float slope = 0.0;
    float a0 = age;
    float r0 = a0 * 1.45;
    float b0 = exp(-abs(dist - r0) * 6.2) * exp(-a0 * 0.4);
    h += b0;
    slope += b0 * sign(dist - r0) * -6.2;
    float a1 = age - 0.42;
    if (a1 > 0.0) {
      float r1 = a1 * 1.3;
      float b1 = exp(-abs(dist - r1) * 6.2) * exp(-a1 * 0.4) * 0.7;
      h += b1;
      slope += b1 * sign(dist - r1) * -6.2;
    }
    float a2 = age - 0.84;
    if (a2 > 0.0) {
      float r2 = a2 * 1.15;
      float b2 = exp(-abs(dist - r2) * 6.2) * exp(-a2 * 0.4) * 0.45;
      h += b2;
      slope += b2 * sign(dist - r2) * -6.2;
    }
    return vec3(h * 0.055, dir.x * slope * 0.055, dir.y * slope * 0.055);
  }

  void main() {
    vec2 xz = (modelMatrix * vec4(position.x, 0.0, position.z, 1.0)).xz;
    float calm = smoothstep(-0.2, 0.9, sin(uTime * 0.15));
    float x = position.x;
    float z = position.z;
    float h =
      calm * sin(x * 0.4 + z * 0.32) * 0.012 +
      calm * sin(x * 1.1 - z * 0.7 + uTime * 0.32) * 0.005;
    float dx =
      calm * cos(x * 0.4 + z * 0.32) * 0.4 * 0.012 +
      calm * cos(x * 1.1 - z * 0.7 + uTime * 0.32) * 1.1 * 0.005;
    float dz =
      calm * cos(x * 0.4 + z * 0.32) * 0.32 * 0.012 +
      calm * cos(x * 1.1 - z * 0.7 + uTime * 0.32) * -0.7 * 0.005;
    float ripple = 0.0;
    for (int i = 0; i < 5; i++) {
      vec3 w = wake(xz, uWakes[i], uWakeOn[i]);
      h += w.x;
      dx += w.y;
      dz += w.z;
      ripple += abs(w.x);
    }
    vec3 s = splashRings(xz);
    h += s.x;
    dx += s.y;
    dz += s.z;
    ripple += abs(s.x);
    vec3 pos = vec3(position.x, position.y + h, position.z);
    vec4 world = modelMatrix * vec4(pos, 1.0);
    vWorld = world.xyz;
    vHeight = h;
    vRipple = ripple;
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
  varying float vRipple;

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
    vec2 still = vWorld.xz;
    float nA = noise(still * 0.22 + vec2(uTime * 0.025, uTime * 0.018));
    float nB = noise(still * 0.7 + 4.0);
    vec3 ripple = vec3((nA - 0.5) * 0.55, 0.0, (nB - 0.5) * 0.4);
    vec3 N = normalize(vNormal + ripple);
    vec3 V = normalize(uCamera - vWorld);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 4.0);
    vec3 H = normalize(uLight + V);
    float sun = pow(max(dot(N, H), 0.0), 260.0);
    float sheen = pow(max(dot(N, H), 0.0), 48.0);
    vec3 tint = mix(uShallow, uDeep, 0.5);
    vec3 col = mix(tint, vec3(0.78, 0.92, 0.9), fresnel * 0.8);
    col += vec3(1.0, 0.97, 0.9) * (sun * 0.95 + sheen * 0.28);
    col = mix(col, vec3(0.86, 0.97, 0.95), clamp(vRipple * 14.0, 0.0, 0.55));
    float fog = smoothstep(18.0, 60.0, distance(uCamera, vWorld));
    col = mix(col, uSky, fog);
    float alpha = mix(0.46, 0.72, fresnel);
    alpha = mix(alpha, 0.78, clamp(vRipple * 8.0, 0.0, 1.0));
    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const ROCKS: Array<[number, number, number, number, string]> = [
  [-6, 2.4, 0.42, 0.55, '#6d675e'],
  [4, -5.2, 0.55, 0.7, '#7a7368'],
  [11, 6.1, 0.32, 0.4, '#5c574f'],
  [16.2, -3.4, 0.48, 0.6, '#847b70'],
  [22, 4.6, 0.36, 0.5, '#6a645b'],
  [28.5, -6.4, 0.6, 0.75, '#756e64'],
  [33, 2.2, 0.28, 0.38, '#8a8174'],
  [39, -4.8, 0.5, 0.62, '#645e56'],
  [46, 5.5, 0.4, 0.5, '#716a60'],
  [-2, -7.2, 0.34, 0.45, '#7d766b'],
  [8.5, 8.4, 0.46, 0.58, '#5e5952'],
  [41.5, 7.2, 0.3, 0.42, '#847c71'],
]

const WEEDS: Array<[number, number]> = [
  [-8, -2.2],
  [1, 3.6],
  [7, -6.5],
  [14, 1.4],
  [19, -4.2],
  [25, 5.8],
  [31, -2.6],
  [36, 3.1],
  [43, -5.4],
  [48, 1.8],
  [12, 7.6],
  [27, 8.2],
]

function RiverBed() {
  const weeds = useRef<Group>(null)
  useFrame(({ clock }) => {
    const group = weeds.current
    if (!group) return
    group.children.forEach((child, index) => {
      child.rotation.z = Math.sin(clock.elapsedTime * 0.7 + index * 0.8) * 0.12
    })
  })
  return (
    <group>
      <ToonMesh position={[18, -2.16, 0]} color="#c6a56b">
        <boxGeometry args={[76, 0.32, 28]} />
      </ToonMesh>
      <ToonMesh position={[6, -1.98, -4]} scale={[3.2, 0.08, 2.2]} color="#b08958" outline={0}>
        <sphereGeometry args={[1, 8, 6]} />
      </ToonMesh>
      <ToonMesh position={[30, -1.98, 3.5]} scale={[4, 0.08, 2.6]} color="#d2b27a" outline={0}>
        <sphereGeometry args={[1, 8, 6]} />
      </ToonMesh>
      <ToonMesh position={[44, -1.98, -6]} scale={[2.4, 0.08, 1.8]} color="#a98452" outline={0}>
        <sphereGeometry args={[1, 8, 6]} />
      </ToonMesh>
      {ROCKS.map(([x, z, sx, sz, color]) => (
        <ToonMesh key={`${x}:${z}`} position={[x, -1.86, z]} scale={[sx, sx * 0.55, sz]} color={color} outline={1.6}>
          <sphereGeometry args={[0.5, 7, 5]} />
        </ToonMesh>
      ))}
      <group ref={weeds}>
        {WEEDS.map(([x, z]) => (
          <group key={`${x}:${z}`} position={[x, -1.98, z]}>
            {[-0.1, 0, 0.1].map((offset, index) => (
              <ToonMesh
                key={offset}
                position={[offset, 0.22, offset * 0.4]}
                rotation={[0.12 * (index - 1), 0, 0.08 * (index - 1)]}
                color={index === 1 ? '#2f7a48' : '#4c9a62'}
                outline={1.3}
              >
                <coneGeometry args={[0.045, 0.48, 5]} />
              </ToonMesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  )
}

function Current() {
  const geometry = useMemo(() => {
    const geo = new PlaneGeometry(74, 24, 80, 24)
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
          uWakes: { value: Array.from({ length: 5 }, () => new Vector2()) },
          uWakeOn: { value: [0, 0, 0, 0, 0] },
          uSplashPos: { value: new Vector2() },
          uSplashTime: { value: -100 },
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
    const wakes = mat.uniforms.uWakes.value as Vector2[]
    const wakeOn = mat.uniforms.uWakeOn.value as number[]
    for (let i = 0; i < fishWakes.length; i += 1) {
      wakes[i].set(fishWakes[i].x, fishWakes[i].z)
      wakeOn[i] = fishWakes[i].on
    }
    wakes[4].set(passerWake.x, passerWake.z)
    wakeOn[4] = passerWake.on
    const splashPos = mat.uniforms.uSplashPos.value as Vector2
    splashPos.set(splash.x, splash.z)
    mat.uniforms.uSplashTime.value = splash.time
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
      fishWakes[i].x = x
      fishWakes[i].z = spec.z
      fishWakes[i].on = 1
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

