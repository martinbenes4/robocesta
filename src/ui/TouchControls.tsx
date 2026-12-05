import { useEffect, useRef, useState } from 'react'
import { levels } from '../game/levels'
import { useGameStore, type RobotKind } from '../store/useGameStore'

export function TouchControls() {
  const stars = useGameStore((state) => state.stars)
  const totalStars = useGameStore((state) => state.totalStars)
  const level = useGameStore((state) => state.level)
  const status = useGameStore((state) => state.status)
  const restart = useGameStore((state) => state.restart)
  const nextLevel = useGameStore((state) => state.nextLevel)
  const hasNext = level < levels.length

  useKeyboard()

  return (
    <div className="pointer-events-none absolute inset-0 z-20 touch-none select-none">
      <RobotPicker />
      <LookPad />
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="rounded-full bg-slate-900/50 px-4 py-2 text-lg font-bold text-white backdrop-blur-sm">
          Level {level} · ★ {stars}/{totalStars}
        </div>
        <button
          type="button"
          className="pointer-events-auto rounded-full bg-white/90 px-4 py-2 text-base font-bold text-slate-900 shadow-md active:scale-95"
          onClick={restart}
        >
          Restart
        </button>
      </div>

      <p className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 hidden -translate-x-1/2 text-sm font-semibold text-white/80 md:block">
        WASD pohyb · mezerník skok
      </p>

      <LevelSelect />
      <Joystick />
      <JumpButton />

      {status === 'won' && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-6">
          <div className="pointer-events-auto w-full max-w-sm rounded-3xl bg-white/95 px-8 py-7 text-center shadow-2xl">
            <p className="text-sm font-bold tracking-wide text-amber-600">LEVEL {level}</p>
            <h2 className="mt-1 text-3xl font-black text-slate-900">Cíl!</h2>
            <p className="mt-2 text-slate-600">
              Robůtek dorazil do brány. Hvězdičky: {stars}/{totalStars}
            </p>
            <button
              type="button"
              className="mt-5 w-full rounded-full bg-amber-400 px-5 py-3 text-lg font-black text-amber-950 shadow-[0_6px_0_0_#c2410c] active:translate-y-0.5 active:shadow-[0_3px_0_0_#c2410c]"
              onClick={hasNext ? nextLevel : restart}
            >
              {hasNext ? `Level ${level + 1}` : 'Hrát znovu'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function LevelSelect() {
  const level = useGameStore((state) => state.level)
  const selectLevel = useGameStore((state) => state.selectLevel)

  return (
    <div className="pointer-events-auto absolute top-[max(4.75rem,calc(env(safe-area-inset-top)+3.75rem))] right-[max(0.75rem,env(safe-area-inset-right))] bottom-36 z-10 flex w-11 flex-col gap-1 overflow-y-auto touch-pan-y">
      {levels.map((_, index) => {
        const number = index + 1
        const active = number === level
        return (
          <button
            key={number}
            type="button"
            aria-label={`Level ${number}`}
            className={`h-9 shrink-0 rounded-full text-sm font-black active:scale-95 ${
              active
                ? 'bg-amber-400 text-amber-950 shadow-[0_3px_0_0_#c2410c]'
                : 'bg-slate-900/55 text-white'
            }`}
            onClick={() => selectLevel(number)}
          >
            {number}
          </button>
        )
      })}
    </div>
  )
}

function RobotPicker() {
  const robot = useGameStore((state) => state.robot)
  const chooseRobot = useGameStore((state) => state.chooseRobot)
  if (robot) return null
  const choices: Array<{ id: RobotKind; title: string; text: string }> = [
    { id: 'tank', title: 'Pásový', text: 'Těžký, drží stopu a pomalu se otáčí.' },
    { id: 'human', title: 'Humanoid', text: 'Rychlejší běh a vyšší skok.' },
    { id: 'spider', title: 'Pavouk', text: 'Hbitý, hned mění směr, skok je nižší.' },
  ]
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-6">
      <div className="w-full max-w-3xl">
        <h1 className="text-center text-3xl font-black text-white">Vyber robota</h1>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              className="rounded-3xl bg-white px-5 py-6 text-left shadow-2xl active:scale-[0.98]"
              onClick={() => chooseRobot(choice.id)}
            >
              <span className="block text-xl font-black text-slate-900">{choice.title}</span>
              <span className="mt-2 block text-sm font-semibold text-slate-600">{choice.text}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function LookPad() {
  const orbitCamera = useGameStore((state) => state.orbitCamera)
  const last = useRef<{ x: number; y: number } | null>(null)

  const end = () => {
    last.current = null
  }

  return (
    <div
      aria-label="Pohled"
      className="pointer-events-auto absolute inset-0"
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        last.current = { x: event.clientX, y: event.clientY }
      }}
      onPointerMove={(event) => {
        if (!last.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return
        const dx = event.clientX - last.current.x
        const dy = event.clientY - last.current.y
        last.current = { x: event.clientX, y: event.clientY }
        orbitCamera(dx * 0.005, dy * 0.003)
      }}
      onPointerUp={end}
      onPointerCancel={end}
    />
  )
}

function useKeyboard() {
  const setKeyboard = useGameStore((state) => state.setKeyboard)
  const setJumpKey = useGameStore((state) => state.setJumpKey)

  useEffect(() => {
    const down = new Set<string>()

    const publish = () => {
      const x = (down.has('KeyD') ? 1 : 0) - (down.has('KeyA') ? 1 : 0)
      const y = (down.has('KeyW') ? 1 : 0) - (down.has('KeyS') ? 1 : 0)
      setKeyboard(x, y)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        event.preventDefault()
        if (!event.repeat) setJumpKey(true)
        return
      }
      if (!['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) return
      event.preventDefault()
      down.add(event.code)
      publish()
    }

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        setJumpKey(false)
        return
      }
      if (!down.has(event.code)) return
      down.delete(event.code)
      publish()
    }

    const onBlur = () => {
      down.clear()
      setKeyboard(0, 0)
      setJumpKey(false)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      setKeyboard(0, 0)
      setJumpKey(false)
    }
  }, [setJumpKey, setKeyboard])
}

function Joystick() {
  const pad = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const setJoystick = useGameStore((state) => state.setJoystick)

  const update = (clientX: number, clientY: number) => {
    const element = pad.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    const max = rect.width * 0.34
    let dx = clientX - (rect.left + rect.width / 2)
    let dy = clientY - (rect.top + rect.height / 2)
    const distance = Math.hypot(dx, dy) || 1
    const clamped = Math.min(distance, max)
    dx = (dx / distance) * clamped
    dy = (dy / distance) * clamped
    setKnob({ x: dx, y: dy })
    let x = dx / max
    let y = -dy / max
    if (Math.hypot(x, y) < 0.16) {
      x = 0
      y = 0
    }
    setJoystick(x, y)
  }

  const end = () => {
    setKnob({ x: 0, y: 0 })
    setJoystick(0, 0)
  }

  return (
    <div
      ref={pad}
      aria-label="Joystick"
      className="pointer-events-auto absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-10 h-36 w-36 rounded-full border-2 border-white/70 bg-white/25 shadow-lg backdrop-blur-sm"
      onPointerDown={(event) => {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        update(event.clientX, event.clientY)
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
        update(event.clientX, event.clientY)
      }}
      onPointerUp={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId)
        }
        end()
      }}
      onPointerCancel={end}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div
        className="absolute top-1/2 left-1/2 h-16 w-16 rounded-full bg-white shadow-md"
        style={{
          transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
        }}
      />
    </div>
  )
}

function JumpButton() {
  const setJumpTouch = useGameStore((state) => state.setJumpTouch)
  const [pressed, setPressed] = useState(false)

  const release = () => {
    setPressed(false)
    setJumpTouch(false)
  }

  return (
    <button
      type="button"
      aria-label="Skok"
      className={`pointer-events-auto absolute right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-10 flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-b from-amber-300 to-orange-500 text-xl font-black tracking-wide text-orange-950 select-none ${
        pressed
          ? 'translate-y-1 shadow-[0_4px_0_0_#c2410c]'
          : 'shadow-[0_8px_0_0_#c2410c]'
      }`}
      onPointerDown={(event) => {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        setPressed(true)
        setJumpTouch(true)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(event) => event.preventDefault()}
    >
      SKOK
    </button>
  )
}
