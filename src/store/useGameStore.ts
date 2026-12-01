import { create } from 'zustand'
import { level1 } from '../game/levels/level1'

export type LevelStatus = 'playing' | 'won'

type Axes = { x: number; y: number }

type GameState = {
  stars: number
  totalStars: number
  status: LevelStatus
  collected: Record<string, boolean>
  restartToken: number
  joystick: Axes
  keyboard: Axes
  jumpTouch: boolean
  jumpKey: boolean
  collectStar: (id: string) => void
  reachGoal: () => void
  restart: () => void
  setJoystick: (x: number, y: number) => void
  setKeyboard: (x: number, y: number) => void
  setJumpTouch: (held: boolean) => void
  setJumpKey: (held: boolean) => void
}

export const useGameStore = create<GameState>((set) => ({
  stars: 0,
  totalStars: level1.stars.length,
  status: 'playing',
  collected: {},
  restartToken: 0,
  joystick: { x: 0, y: 0 },
  keyboard: { x: 0, y: 0 },
  jumpTouch: false,
  jumpKey: false,
  collectStar: (id) =>
    set((state) => {
      if (state.status !== 'playing' || state.collected[id]) return state
      return {
        collected: { ...state.collected, [id]: true },
        stars: state.stars + 1,
      }
    }),
  reachGoal: () =>
    set((state) => (state.status === 'playing' ? { status: 'won' } : state)),
  restart: () =>
    set((state) => ({
      stars: 0,
      collected: {},
      status: 'playing',
      restartToken: state.restartToken + 1,
    })),
  setJoystick: (x, y) => set({ joystick: { x, y } }),
  setKeyboard: (x, y) => set({ keyboard: { x, y } }),
  setJumpTouch: (held) => set({ jumpTouch: held }),
  setJumpKey: (held) => set({ jumpKey: held }),
}))

export function readMoveAxes() {
  const { joystick, keyboard } = useGameStore.getState()
  let x = joystick.x + keyboard.x
  let y = joystick.y + keyboard.y
  const length = Math.hypot(x, y)
  if (length > 1) {
    x /= length
    y /= length
  }
  return { x, y }
}
