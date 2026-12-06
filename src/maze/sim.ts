import { mazes, type Cell, type MazeTemplate } from './levels'

export type Dir = 0 | 1 | 2 | 3
export type Phase = 'ready' | 'play' | 'pause' | 'cleared' | 'over'

type Actor = {
  x: number
  y: number
  dir: Dir | -1
  next: Dir | -1
}

type Enemy = Actor & {
  kind: number
  mode: 'scatter' | 'chase' | 'fright' | 'eyes'
  wait: number
}

export type Match = {
  levelIndex: number
  template: MazeTemplate
  tiles: Cell[]
  w: number
  h: number
  start: { x: number; y: number }
  home: { x: number; y: number }
  tunnelY: number | null
  corners: Array<{ x: number; y: number }>
  player: Actor
  enemies: Enemy[]
  score: number
  lives: number
  pellets: number
  phase: Phase
  phaseTime: number
  fright: number
  chain: number
  mode: 'scatter' | 'chase'
  modeTime: number
  time: number
}

const VECTORS: Array<{ x: number; y: number }> = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
]

function opposite(dir: Dir): Dir {
  return ((dir + 2) % 4) as Dir
}

function cellOpen(match: Match, x: number, y: number) {
  if (match.tunnelY !== null && y === match.tunnelY && (x === -1 || x === match.w)) return true
  if (x < 0 || y < 0 || x >= match.w || y >= match.h) return false
  return match.tiles[y * match.w + x] !== 'wall'
}

function openDir(match: Match, x: number, y: number, dir: Dir) {
  const step = VECTORS[dir]
  return cellOpen(match, x + step.x, y + step.y)
}

function wrap(match: Match, actor: Actor) {
  if (match.tunnelY === null || Math.round(actor.y) !== match.tunnelY) return
  if (actor.x < -0.5) actor.x += match.w
  if (actor.x >= match.w - 0.5) actor.x -= match.w
}

function placeActors(match: Match) {
  match.player = { x: match.start.x, y: match.start.y, dir: -1, next: -1 }
  const spots = [
    { x: match.home.x, y: match.home.y },
    { x: match.home.x - 1, y: match.home.y },
    { x: match.home.x + 1, y: match.home.y },
    { x: match.home.x, y: match.home.y + 1 },
  ]
  match.enemies = spots.slice(0, match.template.spec.enemies).map((spot, kind) => ({
    x: spot.x,
    y: spot.y,
    dir: 3 as Dir,
    next: 3 as Dir,
    kind,
    mode: 'scatter' as const,
    wait: kind * 0.45,
  }))
  match.fright = 0
  match.chain = 200
  match.mode = 'scatter'
  match.modeTime = match.template.spec.scatter
}

export function createMatch(levelIndex: number): Match {
  const template = mazes[Math.max(0, Math.min(mazes.length - 1, levelIndex))]
  const match: Match = {
    levelIndex: mazes.indexOf(template),
    template,
    tiles: template.tiles.slice(),
    w: template.width,
    h: template.height,
    start: template.start,
    home: template.home,
    tunnelY: template.tunnelY,
    corners: [
      { x: 1, y: 1 },
      { x: template.width - 2, y: 1 },
      { x: 1, y: template.height - 2 },
      { x: template.width - 2, y: template.height - 2 },
    ],
    player: { x: template.start.x, y: template.start.y, dir: -1, next: -1 },
    enemies: [],
    score: 0,
    lives: 3,
    pellets: template.pellets,
    phase: 'ready',
    phaseTime: 0.7,
    fright: 0,
    chain: 200,
    mode: 'scatter',
    modeTime: template.spec.scatter,
    time: 0,
  }
  placeActors(match)
  return match
}

export function loadLevel(match: Match, levelIndex: number, keepScore: boolean) {
  const next = createMatch(levelIndex)
  match.levelIndex = next.levelIndex
  match.template = next.template
  match.tiles = next.tiles
  match.w = next.w
  match.h = next.h
  match.start = next.start
  match.home = next.home
  match.tunnelY = next.tunnelY
  match.corners = next.corners
  match.pellets = next.pellets
  match.phase = 'ready'
  match.phaseTime = 0.7
  match.time = 0
  if (!keepScore) {
    match.score = 0
    match.lives = 3
  }
  placeActors(match)
}

function moveActor(match: Match, actor: Actor, speed: number, dt: number, steer: ((actor: Actor) => void) | null) {
  if (actor.dir === -1) {
    if (actor.next === -1 || !openDir(match, Math.round(actor.x), Math.round(actor.y), actor.next)) return
    actor.dir = actor.next
  }
  if (actor.next !== -1 && actor.next === opposite(actor.dir)) actor.dir = actor.next

  let remain = speed * dt
  let guard = 0
  while (remain > 1e-4 && guard < 4) {
    guard += 1
    if (Math.abs(actor.x - Math.round(actor.x)) < 1e-4) actor.x = Math.round(actor.x)
    if (Math.abs(actor.y - Math.round(actor.y)) < 1e-4) actor.y = Math.round(actor.y)
    const cx = Math.round(actor.x)
    const cy = Math.round(actor.y)
    const centered = actor.x === cx && actor.y === cy
    if (centered && steer) steer(actor)
    if (centered && actor.next !== -1 && actor.next !== actor.dir && openDir(match, cx, cy, actor.next)) {
      actor.dir = actor.next
    }
    if (centered && !openDir(match, cx, cy, actor.dir)) return
    const step = VECTORS[actor.dir]
    let dist = 1
    if (step.x === 1) dist = Math.ceil(actor.x + 1e-4) - actor.x
    else if (step.x === -1) dist = actor.x - Math.floor(actor.x - 1e-4)
    else if (step.y === 1) dist = Math.ceil(actor.y + 1e-4) - actor.y
    else dist = actor.y - Math.floor(actor.y - 1e-4)
    if (dist < 1e-4) dist = 1
    const travel = Math.min(remain, dist)
    actor.x += step.x * travel
    actor.y += step.y * travel
    remain -= travel
    wrap(match, actor)
  }
}

function aim(match: Match, enemy: Enemy) {
  const px = Math.round(match.player.x)
  const py = Math.round(match.player.y)
  const ahead = match.player.dir === -1 ? { x: 0, y: 0 } : VECTORS[match.player.dir]
  if (match.mode === 'scatter') return match.corners[enemy.kind] ?? match.corners[0]
  if (enemy.kind === 0) return { x: px, y: py }
  if (enemy.kind === 1) return { x: px + ahead.x * 4, y: py + ahead.y * 4 }
  if (enemy.kind === 2) {
    const leadX = px + ahead.x * 2
    const leadY = py + ahead.y * 2
    const red = match.enemies[0]
    return { x: leadX + (leadX - red.x), y: leadY + (leadY - red.y) }
  }
  const far = Math.abs(px - enemy.x) + Math.abs(py - enemy.y) > 8
  return far ? { x: px, y: py } : match.corners[3]
}

function steerEnemy(match: Match, enemy: Enemy) {
  const cx = Math.round(enemy.x)
  const cy = Math.round(enemy.y)
  if (enemy.mode === 'eyes' && cx === match.home.x && cy === match.home.y) enemy.mode = match.mode
  const back = enemy.dir === -1 ? -1 : opposite(enemy.dir)
  const order: Dir[] = [3, 2, 1, 0]
  const open = order.filter((dir) => dir !== back && openDir(match, cx, cy, dir))
  const choices = open.length > 0 ? open : order.filter((dir) => openDir(match, cx, cy, dir))
  if (choices.length === 0 || enemy.dir === -1) return
  if (enemy.mode === 'fright') {
    const pick = choices[Math.floor(Math.random() * choices.length)]
    enemy.dir = pick
    enemy.next = pick
    return
  }
  const target = enemy.mode === 'eyes' ? match.home : aim(match, enemy)
  let best = choices[0]
  let bestDist = Number.POSITIVE_INFINITY
  for (const dir of choices) {
    const step = VECTORS[dir]
    const dist = Math.abs(cx + step.x - target.x) + Math.abs(cy + step.y - target.y)
    if (dist < bestDist) {
      bestDist = dist
      best = dir
    }
  }
  enemy.dir = best
  enemy.next = best
}

function startFright(match: Match) {
  match.fright = match.template.spec.fright
  match.chain = 200
  for (const enemy of match.enemies) {
    if (enemy.mode === 'eyes') continue
    enemy.mode = 'fright'
    enemy.wait = 0
    if (enemy.dir === -1) continue
    const back = opposite(enemy.dir)
    const cx = Math.round(enemy.x)
    const cy = Math.round(enemy.y)
    if (openDir(match, cx, cy, back)) {
      enemy.dir = back
      enemy.next = back
    }
  }
}

function eat(match: Match) {
  const tx = Math.round(match.player.x)
  const ty = Math.round(match.player.y)
  if (Math.abs(match.player.x - tx) > 0.35 || Math.abs(match.player.y - ty) > 0.35) return
  if (tx < 0 || ty < 0 || tx >= match.w || ty >= match.h) return
  const index = ty * match.w + tx
  const tile = match.tiles[index]
  if (tile !== 'pellet' && tile !== 'power') return
  match.tiles[index] = 'empty'
  match.score += tile === 'power' ? 50 : 10
  match.pellets -= 1
  if (tile === 'power') startFright(match)
  if (match.pellets <= 0) match.phase = 'cleared'
}

function collide(match: Match) {
  for (const enemy of match.enemies) {
    if (enemy.mode === 'eyes') continue
    const dx = enemy.x - match.player.x
    const dy = enemy.y - match.player.y
    if (dx * dx + dy * dy > 0.36) continue
    if (enemy.mode === 'fright') {
      enemy.mode = 'eyes'
      match.score += match.chain
      match.chain *= 2
      continue
    }
    match.lives -= 1
    match.phase = match.lives > 0 ? 'pause' : 'over'
    match.phaseTime = 0.9
    return
  }
}

export function setDirection(match: Match, dir: Dir) {
  if (match.phase === 'cleared' || match.phase === 'over' || match.phase === 'pause') return
  match.player.next = dir
  if (match.phase === 'ready') match.phase = 'play'
}

export function updateMatch(match: Match, dt: number) {
  const frame = Math.min(0.05, Math.max(0, dt))
  match.time += frame
  if (match.phase === 'ready') {
    match.phaseTime -= frame
    if (match.phaseTime <= 0) match.phase = 'play'
    return
  }
  if (match.phase === 'pause') {
    match.phaseTime -= frame
    if (match.phaseTime <= 0) {
      placeActors(match)
      match.phase = 'ready'
      match.phaseTime = 0.55
    }
    return
  }
  if (match.phase !== 'play') return

  if (match.fright > 0) {
    match.fright -= frame
    if (match.fright <= 0) {
      match.chain = 200
      for (const enemy of match.enemies) {
        if (enemy.mode === 'fright') enemy.mode = match.mode
      }
    }
  } else {
    match.modeTime -= frame
    if (match.modeTime <= 0) {
      match.mode = match.mode === 'scatter' ? 'chase' : 'scatter'
      match.modeTime = match.mode === 'chase' ? match.template.spec.chase : match.template.spec.scatter
      for (const enemy of match.enemies) {
        if (enemy.mode === 'chase' || enemy.mode === 'scatter') enemy.mode = match.mode
        if (enemy.dir === -1) continue
        const back = opposite(enemy.dir)
        enemy.dir = back
        enemy.next = back
      }
    }
  }

  moveActor(match, match.player, match.template.spec.playerSpeed, frame, null)
  eat(match)
  if (match.phase !== 'play') return

  for (const enemy of match.enemies) {
    if (enemy.wait > 0 && enemy.mode !== 'eyes') {
      enemy.wait -= frame
      continue
    }
    const speed =
      enemy.mode === 'eyes'
        ? match.template.spec.playerSpeed * 1.55
        : enemy.mode === 'fright'
          ? match.template.spec.enemySpeed * 0.55
          : match.template.spec.enemySpeed
    moveActor(match, enemy, speed, frame, (actor) => steerEnemy(match, actor as Enemy))
  }
  collide(match)
}
