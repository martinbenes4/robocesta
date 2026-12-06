import { useEffect, useRef, useState } from 'react'
import { levels } from '../game/levels'
import { useGameStore, type RobotKind } from '../store/useGameStore'

export function TouchControls() {
  const stars = useGameStore((state) => state.stars)
  const totalStars = useGameStore((state) => state.totalStars)
  const level = useGameStore((state) => state.level)
  const status = useGameStore((state) => state.status)
  const restart = useGameStore((state) => state.restart)
  const changeRobot = useGameStore((state) => state.changeRobot)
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
        <div className="flex gap-2">
          <button
            type="button"
            className="pointer-events-auto rounded-full bg-white/90 px-4 py-2 text-base font-bold text-slate-900 shadow-md active:scale-95"
            onClick={changeRobot}
          >
            Postava
          </button>
          <button
            type="button"
            className="pointer-events-auto rounded-full bg-white/90 px-4 py-2 text-base font-bold text-slate-900 shadow-md active:scale-95"
            onClick={restart}
          >
            Restart
          </button>
        </div>
      </div>

      <p className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 hidden -translate-x-1/2 text-sm font-semibold text-white/80 md:block">
        Šipky nebo WASD · mezerník skok
      </p>

      <LevelSelect />
      <Joystick />
      <SuperJumpButton />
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
  const openMaze = useGameStore((state) => state.openMaze)
  if (robot) return null
  const choices: Array<{ id: RobotKind; title: string; text: string }> = [
    { id: 'tank', title: 'Pásový', text: 'Těžký, drží stopu a pomalu se otáčí.' },
    { id: 'human', title: 'Humanoid', text: 'Rychlejší běh a vyšší skok.' },
    { id: 'spider', title: 'Pavouk', text: 'Hbitý, hned mění směr a skočí dál.' },
  ]
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-slate-950/75 p-6">
      <div className="w-full max-w-5xl">
        <h1 className="text-center text-3xl font-black text-white">Vyber robota</h1>
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              className="rounded-3xl bg-white px-4 py-4 text-left shadow-2xl active:scale-[0.98]"
              onClick={() => chooseRobot(choice.id)}
            >
              <RobotPortrait kind={choice.id} />
              <span className="mt-3 block text-xl font-black text-slate-900">{choice.title}</span>
              <span className="mt-1 block text-sm font-semibold text-slate-600">{choice.text}</span>
            </button>
          ))}
          <button
            type="button"
            className="rounded-3xl bg-white px-4 py-4 text-left shadow-2xl active:scale-[0.98]"
            onClick={openMaze}
          >
            <MazePortrait />
            <span className="mt-3 block text-xl font-black text-slate-900">Bludiště</span>
            <span className="mt-1 block text-sm font-semibold text-slate-600">
              Sbírej články a utíkej hlídačům.
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}

function MazePortrait() {
  return (
    <svg viewBox="0 0 160 120" className="h-24 w-full" role="img" aria-label="Bludiště">
      <rect width="160" height="120" rx="18" fill="#07141c" />
      <path
        d="M18 18 H62 V42 H40 V78 H84 V42 H106 V18 H142 V102 H106 V78 H84 V102 H18 Z"
        fill="#1c6c86"
      />
      <circle cx="52" cy="60" r="4" fill="#ffe08a" />
      <circle cx="74" cy="60" r="4" fill="#ffe08a" />
      <circle cx="96" cy="30" r="7" fill="#ffb020" />
      <circle cx="30" cy="92" r="10" fill="#ffd84a" />
      <path d="M30 92 L40 86 L40 98 Z" fill="#07141c" />
      <circle cx="124" cy="60" r="9" fill="#ff4d4d" />
      <circle cx="120" cy="58" r="2" fill="#fff" />
      <circle cx="128" cy="58" r="2" fill="#fff" />
    </svg>
  )
}

function RobotPortrait({ kind }: { kind: RobotKind }) {
  if (kind === 'human') {
    return (
      <svg viewBox="0 0 120 140" className="h-24 w-full" role="img" aria-label="Humanoid">
        <rect width="120" height="140" rx="18" fill="#d5dee6" />
        <circle cx="60" cy="30" r="16" fill="#f3f6f8" />
        <rect x="50" y="24" width="20" height="9" rx="2" fill="#062028" />
        <rect x="40" y="48" width="40" height="32" rx="7" fill="#f3f6f8" />
        <rect x="24" y="52" width="14" height="28" rx="5" fill="#b7c2cc" />
        <rect x="82" y="52" width="14" height="28" rx="5" fill="#b7c2cc" />
        <rect x="46" y="80" width="11" height="34" rx="4" fill="#e7eef2" />
        <rect x="63" y="80" width="11" height="34" rx="4" fill="#e7eef2" />
        <rect x="42" y="110" width="18" height="8" rx="2" fill="#3a4450" />
        <rect x="60" y="110" width="18" height="8" rx="2" fill="#3a4450" />
      </svg>
    )
  }
  if (kind === 'spider') {
    return (
      <svg viewBox="0 0 160 140" className="h-24 w-full" role="img" aria-label="Pavouk">
        <rect width="160" height="140" rx="18" fill="#c5ced6" />
        <g stroke="#343d46" strokeWidth="7" strokeLinecap="round" fill="none">
          <path d="M70 62 L28 28" />
          <path d="M90 62 L132 28" />
          <path d="M64 68 L18 62" />
          <path d="M96 68 L142 62" />
          <path d="M64 76 L22 104" />
          <path d="M96 76 L138 104" />
          <path d="M72 80 L48 122" />
          <path d="M88 80 L112 122" />
        </g>
        <ellipse cx="80" cy="72" rx="30" ry="20" fill="#2a3138" />
        <rect x="100" y="62" width="18" height="16" rx="3" fill="#1a2026" />
        <rect x="114" y="66" width="6" height="8" rx="1" fill="#3de7ff" />
        <rect x="58" y="60" width="8" height="6" rx="1" fill="#ffb020" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 160 120" className="h-24 w-full" role="img" aria-label="Pásový">
      <rect width="160" height="120" rx="18" fill="#d5dee6" />
      <rect x="18" y="68" width="124" height="32" rx="10" fill="#2a3138" />
      <rect x="30" y="76" width="16" height="16" rx="2" fill="#141820" />
      <rect x="54" y="76" width="16" height="16" rx="2" fill="#141820" />
      <rect x="78" y="76" width="16" height="16" rx="2" fill="#141820" />
      <rect x="102" y="76" width="16" height="16" rx="2" fill="#141820" />
      <rect x="36" y="30" width="82" height="42" rx="8" fill="#f3f6f8" />
      <rect x="44" y="38" width="26" height="16" rx="3" fill="#d5dee6" />
      <circle cx="108" cy="48" r="14" fill="#e7eef2" />
      <rect x="114" y="42" width="8" height="12" rx="2" fill="#062028" />
      <rect x="28" y="42" width="8" height="8" rx="1" fill="#ffb020" />
    </svg>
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
      const right = down.has('KeyD') || down.has('ArrowRight')
      const left = down.has('KeyA') || down.has('ArrowLeft')
      const forward = down.has('KeyW') || down.has('ArrowUp')
      const back = down.has('KeyS') || down.has('ArrowDown')
      setKeyboard((right ? 1 : 0) - (left ? 1 : 0), (forward ? 1 : 0) - (back ? 1 : 0))
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        event.preventDefault()
        if (!event.repeat) setJumpKey(true)
        return
      }
      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
        event.preventDefault()
        if (!event.repeat) useGameStore.getState().setSuperKey(true)
        return
      }
      if (!['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) return
      event.preventDefault()
      down.add(event.code)
      publish()
    }

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        setJumpKey(false)
        return
      }
      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
        useGameStore.getState().setSuperKey(false)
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
      useGameStore.getState().setSuperKey(false)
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
      useGameStore.getState().setSuperKey(false)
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

function SuperJumpButton() {
  const superLeft = useGameStore((state) => state.superLeft)
  const setSuperTouch = useGameStore((state) => state.setSuperTouch)
  const [pressed, setPressed] = useState(false)
  const ready = superLeft > 0

  const release = () => {
    setPressed(false)
    setSuperTouch(false)
  }

  return (
    <button
      type="button"
      aria-label={`Super skok, zbývá ${superLeft}`}
      className={`pointer-events-auto absolute right-[max(4.6rem,calc(env(safe-area-inset-right)+3.6rem))] bottom-[max(9.6rem,calc(env(safe-area-inset-bottom)+8.1rem))] z-10 flex h-16 w-24 flex-col items-center justify-center rounded-full bg-gradient-to-b from-sky-200 to-blue-500 text-sky-950 select-none ${
        ready ? '' : 'opacity-40'
      } ${
        pressed && ready
          ? 'translate-y-1 shadow-[0_3px_0_0_#1d4ed8]'
          : 'shadow-[0_6px_0_0_#1d4ed8]'
      }`}
      onPointerDown={(event) => {
        if (!ready) return
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        setPressed(true)
        setSuperTouch(true)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="text-[11px] font-black leading-none tracking-wide">SUPER</span>
      <span className="text-sm font-black leading-tight">SKOK {superLeft}</span>
    </button>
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
