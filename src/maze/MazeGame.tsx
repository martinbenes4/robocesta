import { useEffect, useRef, useState } from 'react'
import { useGameStore } from '../store/useGameStore'
import { mazes } from './levels'
import { createMatch, loadLevel, setDirection, updateMatch, type Dir, type Match, type Phase } from './sim'

type Hud = {
  score: number
  lives: number
  pellets: number
  phase: Phase
  level: number
}

const ENEMY_COLORS = ['#ff4d4d', '#ff77c8', '#3de7ff', '#ffb020']

function snapshot(match: Match): Hud {
  return {
    score: match.score,
    lives: match.lives,
    pellets: match.pellets,
    phase: match.phase,
    level: match.levelIndex + 1,
  }
}

function keyDir(key: string): Dir | undefined {
  if (key === 'ArrowRight' || key === 'd' || key === 'D') return 0
  if (key === 'ArrowDown' || key === 's' || key === 'S') return 1
  if (key === 'ArrowLeft' || key === 'a' || key === 'A') return 2
  if (key === 'ArrowUp' || key === 'w' || key === 'W') return 3
  return undefined
}

type Firework = {
  start: number
  x: number
  y: number
  color: string
  life: number
  sparks: Array<{ angle: number; speed: number }>
}

const FIREWORK_COLORS = ['#ffd84a', '#ff77c8', '#3de7ff', '#ffb020', '#fff4c2', '#ff4d4d', '#8dffb0']

function makeFireworks(now: number): Firework[] {
  return Array.from({ length: 12 }, (_, index) => {
    const sparks = Array.from({ length: 28 }, (_, spark) => ({
      angle: (spark / 28) * Math.PI * 2 + index * 0.17,
      speed: 78 + (index % 4) * 22 + (spark % 5) * 10,
    }))
    return {
      start: now + (index % 6) * 0.34 + Math.floor(index / 6) * 2.1,
      x: 0.14 + ((index * 47) % 73) / 100,
      y: 0.16 + ((index * 29) % 38) / 100,
      color: FIREWORK_COLORS[index % FIREWORK_COLORS.length],
      life: 1.25,
      sparks,
    }
  })
}

function drawFireworks(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, show: Firework[]) {
  for (const burst of show) {
    const originX = burst.x * width
    const originY = burst.y * height
    const launch = burst.start - 0.42
    if (time < launch || time > burst.start + burst.life) continue
    if (time < burst.start) {
      const climb = (time - launch) / 0.42
      ctx.fillStyle = burst.color
      ctx.beginPath()
      ctx.arc(originX, height * 0.96 + (originY - height * 0.96) * climb, 2.6, 0, Math.PI * 2)
      ctx.fill()
      continue
    }
    const age = time - burst.start
    const fade = 1 - age / burst.life
    if (age < 0.1) {
      ctx.globalAlpha = 1 - age / 0.1
      ctx.fillStyle = '#fffaf0'
      ctx.beginPath()
      ctx.arc(originX, originY, 12, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = burst.color
    for (const spark of burst.sparks) {
      const distance = spark.speed * age
      const x = originX + Math.cos(spark.angle) * distance
      const y = originY + Math.sin(spark.angle) * distance + 90 * age * age
      ctx.globalAlpha = Math.max(0, fade)
      ctx.beginPath()
      ctx.arc(x, y, 2.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}

function drawMatch(canvas: HTMLCanvasElement, match: Match, fireworks: Firework[]) {
  const parent = canvas.parentElement
  if (!parent) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const width = parent.clientWidth
  const height = parent.clientHeight
  const pixelWidth = Math.max(1, Math.floor(width * dpr))
  const pixelHeight = Math.max(1, Math.floor(height * dpr))
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth
    canvas.height = pixelHeight
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#07141c'
  ctx.fillRect(0, 0, width, height)

  const tile = Math.min(width / match.w, height / match.h)
  const originX = (width - tile * match.w) / 2
  const originY = (height - tile * match.h) / 2
  const at = (x: number, y: number) => ({
    x: originX + (x + 0.5) * tile,
    y: originY + (y + 0.5) * tile,
  })

  ctx.fillStyle = '#1c6c86'
  for (let y = 0; y < match.h; y += 1) {
    for (let x = 0; x < match.w; x += 1) {
      if (match.tiles[y * match.w + x] !== 'wall') continue
      ctx.fillRect(originX + x * tile, originY + y * tile, tile + 0.5, tile + 0.5)
    }
  }
  ctx.strokeStyle = '#061016'
  ctx.lineWidth = Math.max(2, tile * 0.09)
  ctx.beginPath()
  for (let y = 0; y < match.h; y += 1) {
    for (let x = 0; x < match.w; x += 1) {
      if (match.tiles[y * match.w + x] !== 'wall') continue
      const left = originX + x * tile
      const top = originY + y * tile
      const open = (nx: number, ny: number) =>
        nx < 0 || ny < 0 || nx >= match.w || ny >= match.h || match.tiles[ny * match.w + nx] !== 'wall'
      if (open(x - 1, y)) {
        ctx.moveTo(left, top)
        ctx.lineTo(left, top + tile)
      }
      if (open(x + 1, y)) {
        ctx.moveTo(left + tile, top)
        ctx.lineTo(left + tile, top + tile)
      }
      if (open(x, y - 1)) {
        ctx.moveTo(left, top)
        ctx.lineTo(left + tile, top)
      }
      if (open(x, y + 1)) {
        ctx.moveTo(left, top + tile)
        ctx.lineTo(left + tile, top + tile)
      }
    }
  }
  ctx.stroke()

  for (let y = 0; y < match.h; y += 1) {
    for (let x = 0; x < match.w; x += 1) {
      const tileKind = match.tiles[y * match.w + x]
      if (tileKind !== 'pellet' && tileKind !== 'power') continue
      const point = at(x, y)
      if (tileKind === 'power') {
        const pulse = 0.28 + Math.sin(match.time * 6) * 0.05
        ctx.fillStyle = '#ffb020'
        ctx.beginPath()
        ctx.arc(point.x, point.y, tile * pulse, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#fff4c2'
        ctx.beginPath()
        ctx.arc(point.x, point.y, tile * pulse * 0.55, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.fillStyle = '#ffe08a'
        ctx.beginPath()
        ctx.arc(point.x, point.y, Math.max(1.5, tile * 0.12), 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  for (const enemy of match.enemies) {
    const point = at(enemy.x, enemy.y)
    const radius = tile * 0.4
    if (enemy.mode === 'eyes') {
      drawEyes(ctx, point.x, point.y, radius, enemy.dir, '#d7e4ea')
      continue
    }
    const frightened = enemy.mode === 'fright'
    const blink = frightened && match.fright < 2 && Math.floor(match.time * 8) % 2 === 0
    ctx.fillStyle = blink ? '#d7defa' : frightened ? '#2f3d9e' : ENEMY_COLORS[enemy.kind]
    ctx.strokeStyle = '#061016'
    ctx.lineWidth = Math.max(1.5, tile * 0.06)
    ctx.beginPath()
    ctx.arc(point.x, point.y, radius, Math.PI, 0)
    ctx.lineTo(point.x + radius, point.y + radius * 0.75)
    ctx.lineTo(point.x + radius * 0.5, point.y + radius * 0.45)
    ctx.lineTo(point.x, point.y + radius * 0.75)
    ctx.lineTo(point.x - radius * 0.5, point.y + radius * 0.45)
    ctx.lineTo(point.x - radius, point.y + radius * 0.75)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    drawEyes(ctx, point.x, point.y - radius * 0.05, radius, enemy.dir, frightened ? '#d7defa' : '#fff')
  }

  if (match.phase !== 'pause' || Math.floor(match.time * 8) % 2 === 0) {
    const point = at(match.player.x, match.player.y)
    const radius = tile * 0.42
    const facing = match.player.dir === -1 ? 0 : match.player.dir
    const base = [0, Math.PI / 2, Math.PI, -Math.PI / 2][facing]
    const moving = match.player.dir !== -1 && match.phase === 'play'
    const mouth = moving ? Math.abs(Math.sin(match.time * 14)) * 0.55 : 0.08
    ctx.fillStyle = '#ffd84a'
    ctx.strokeStyle = '#1a1204'
    ctx.lineWidth = Math.max(1.5, tile * 0.07)
    ctx.beginPath()
    ctx.moveTo(point.x, point.y)
    ctx.arc(point.x, point.y, radius, base + mouth, base + Math.PI * 2 - mouth)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  if (fireworks.length > 0) drawFireworks(ctx, width, height, match.time, fireworks)
}

function drawEyes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  dir: number,
  color: string,
) {
  const look =
    dir < 0 ? { x: 0, y: 0 } : [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }][dir]
  for (const side of [-1, 1]) {
    const eyeX = x + side * radius * 0.32
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(eyeX, y, radius * 0.22, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#102028'
    ctx.beginPath()
    ctx.arc(eyeX + look.x * radius * 0.08, y + look.y * radius * 0.08, radius * 0.1, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function MazeGame() {
  const backToPicker = useGameStore((state) => state.backToPicker)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const matchRef = useRef<Match | null>(null)
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const [hud, setHud] = useState<Hud>({
    score: 0,
    lives: 3,
    pellets: mazes[0].pellets,
    phase: 'ready',
    level: 1,
  })

  useEffect(() => {
    const match = createMatch(0)
    matchRef.current = match
    const fireworks: Firework[] = []
    let celebrating = false
    let frame = 0
    let last = performance.now()
    const hudKey = { value: '' }
    const publish = () => {
      const key = `${match.score}|${match.lives}|${match.pellets}|${match.phase}|${match.levelIndex}`
      const root = rootRef.current
      if (root) {
        root.dataset.px = match.player.x.toFixed(2)
        root.dataset.py = match.player.y.toFixed(2)
        root.dataset.score = String(match.score)
        root.dataset.pellets = String(match.pellets)
        root.dataset.phase = match.phase
        root.dataset.level = String(match.levelIndex + 1)
        root.dataset.mw = String(match.w)
        root.dataset.mh = String(match.h)
        root.dataset.lives = String(match.lives)
      }
      if (key === hudKey.value) return
      hudKey.value = key
      setHud(snapshot(match))
    }
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      updateMatch(match, dt)
      if (match.phase === 'cleared') {
        if (!celebrating) {
          celebrating = true
          fireworks.splice(0, fireworks.length, ...makeFireworks(match.time))
        }
      } else if (celebrating) {
        celebrating = false
        fireworks.splice(0, fireworks.length)
      }
      const canvas = canvasRef.current
      if (canvas) drawMatch(canvas, match, fireworks)
      publish()
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    const onKey = (event: KeyboardEvent) => {
      const dir = keyDir(event.key)
      if (dir === undefined) return
      event.preventDefault()
      setDirection(match, dir)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const goTo = (levelIndex: number, keepScore: boolean) => {
    const match = matchRef.current
    if (!match) return
    loadLevel(match, levelIndex, keepScore)
    setHud(snapshot(match))
  }
  const press = (dir: Dir) => {
    const match = matchRef.current
    if (match) setDirection(match, dir)
  }

  return (
    <div ref={rootRef} className="flex h-dvh w-full touch-none flex-col bg-[#07141c] text-white select-none">
      <header className="flex items-center gap-2 px-3 pt-[max(0.6rem,env(safe-area-inset-top))]">
        <button
          type="button"
          className="rounded-full bg-white/90 px-4 py-2 text-sm font-bold text-slate-900"
          onClick={backToPicker}
        >
          Zpět
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black">
            Bludiště · Level {hud.level} · {hud.score}
          </p>
          <p className="text-xs font-semibold text-white/70">Zbývá {hud.pellets} článků</p>
        </div>
        <div className="flex gap-1" aria-label={`Životy ${hud.lives}`}>
          {Array.from({ length: hud.lives }, (_, index) => (
            <span key={index} className="h-3.5 w-3.5 rounded-full bg-[#ffd84a]" />
          ))}
        </div>
      </header>
      <div className="flex gap-1 overflow-x-auto px-3 py-2">
        {mazes.map((_, index) => (
          <button
            key={index}
            type="button"
            aria-label={`Level ${index + 1}`}
            className={`h-8 w-8 shrink-0 rounded-full text-sm font-black ${
              hud.level === index + 1 ? 'bg-amber-400 text-amber-950' : 'bg-white/15 text-white'
            }`}
            onClick={() => goTo(index, false)}
          >
            {index + 1}
          </button>
        ))}
      </div>
      <div className="relative min-h-0 flex-1">
        <canvas
          ref={canvasRef}
          className="h-full w-full touch-none"
          onPointerDown={(event) => {
            swipe.current = { x: event.clientX, y: event.clientY }
          }}
          onPointerUp={(event) => {
            const start = swipe.current
            if (!start) return
            const dx = event.clientX - start.x
            const dy = event.clientY - start.y
            if (Math.hypot(dx, dy) < 24) return
            press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3)
          }}
        />
        {hud.phase === 'ready' && (
          <p className="pointer-events-none absolute inset-x-0 top-6 text-center text-2xl font-black text-white">
            Připraven
          </p>
        )}
        {(hud.phase === 'cleared' || hud.phase === 'over') && (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <div className="w-full max-w-sm rounded-3xl bg-white px-6 py-6 text-center text-slate-900 shadow-2xl">
              <h2 className="text-3xl font-black">
                {hud.phase === 'over' ? 'Konec hry' : hud.level === mazes.length ? 'Bludiště hotové' : 'Level splněn'}
              </h2>
              <p className="mt-2 font-semibold text-slate-600">Skóre {hud.score}</p>
              <button
                type="button"
                className="mt-5 w-full rounded-full bg-amber-400 px-5 py-3 text-lg font-black text-amber-950"
                onClick={() =>
                  goTo(
                    hud.phase === 'over' ? hud.level - 1 : hud.level < mazes.length ? hud.level : 0,
                    hud.phase === 'cleared' && hud.level < mazes.length,
                  )
                }
              >
                {hud.phase === 'over' ? 'Znovu' : hud.level === mazes.length ? 'Hrát znovu' : `Level ${hud.level + 1}`}
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between px-3 pt-2 pb-[max(0.8rem,env(safe-area-inset-bottom))]">
        <div className="grid w-36 grid-cols-3 gap-1">
          <span />
          <Pad dir={3} label="Nahoru" onDir={press} />
          <span />
          <Pad dir={2} label="Doleva" onDir={press} />
          <span />
          <Pad dir={0} label="Doprava" onDir={press} />
          <span />
          <Pad dir={1} label="Dolů" onDir={press} />
          <span />
        </div>
        <p className="hidden text-sm font-semibold text-white/70 md:block">Šipky nebo WASD</p>
      </div>
    </div>
  )
}

function Pad({ dir, label, onDir }: { dir: Dir; label: string; onDir: (dir: Dir) => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex h-11 items-center justify-center rounded-2xl bg-white/90 text-lg font-black text-slate-900"
      onPointerDown={(event) => {
        event.preventDefault()
        onDir(dir)
      }}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
        <path
          d={dir === 3 ? 'M12 5 L18 15 H6 Z' : dir === 1 ? 'M12 19 L6 9 H18 Z' : dir === 2 ? 'M5 12 L15 6 V18 Z' : 'M19 12 L9 18 V6 Z'}
          fill="currentColor"
        />
      </svg>
    </button>
  )
}
