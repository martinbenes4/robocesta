import { Canvas } from '@react-three/fiber'
import { Game } from './game/Game'
import { TouchControls } from './ui/TouchControls'

export default function App() {
  return (
    <div className="relative h-dvh w-full overflow-hidden touch-none select-none">
      <Canvas
        dpr={[1, 1.5]}
        shadows={false}
        camera={{ position: [-8.6, 7.8, 0], fov: 48, near: 0.1, far: 160 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Game />
      </Canvas>
      <TouchControls />
    </div>
  )
}
