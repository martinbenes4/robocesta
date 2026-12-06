import { Canvas } from '@react-three/fiber'
import { Game } from './game/Game'
import { MazeGame } from './maze/MazeGame'
import { useGameStore } from './store/useGameStore'
import { TouchControls } from './ui/TouchControls'

export default function App() {
  const activity = useGameStore((state) => state.activity)
  if (activity === 'maze') return <MazeGame />
  return (
    <div className="relative h-dvh w-full overflow-hidden touch-none select-none">
      <Canvas
        dpr={[1, 1.5]}
        shadows={false}
        camera={{ fov: 48, near: 0.1, far: 160, position: [-8.6, 7.8, 0] }}
        gl={{ antialias: true, powerPreference: 'default' }}
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <Game />
      </Canvas>
      <TouchControls />
    </div>
  )
}
