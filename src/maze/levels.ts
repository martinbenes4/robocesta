export type Cell = 'wall' | 'pellet' | 'power' | 'empty'

export type MazeSpec = {
  cols: number
  rows: number
  loops: number
  enemies: number
  playerSpeed: number
  enemySpeed: number
  fright: number
  scatter: number
  chase: number
  tunnel: boolean
}

export type MazeTemplate = {
  spec: MazeSpec
  width: number
  height: number
  tiles: Cell[]
  start: { x: number; y: number }
  home: { x: number; y: number }
  tunnelY: number | null
  pellets: number
}

export const mazeSpecs: MazeSpec[] = [
  { cols: 7, rows: 7, loops: 0.62, enemies: 2, playerSpeed: 4.08, enemySpeed: 3.2, fright: 8, scatter: 7, chase: 18, tunnel: false },
  { cols: 8, rows: 8, loops: 0.55, enemies: 3, playerSpeed: 4.16, enemySpeed: 3.36, fright: 7.5, scatter: 6.5, chase: 18, tunnel: false },
  { cols: 9, rows: 9, loops: 0.48, enemies: 3, playerSpeed: 4.24, enemySpeed: 3.48, fright: 7, scatter: 6, chase: 16, tunnel: false },
  { cols: 9, rows: 11, loops: 0.42, enemies: 4, playerSpeed: 4.32, enemySpeed: 3.6, fright: 6.5, scatter: 5.5, chase: 16, tunnel: true },
  { cols: 11, rows: 11, loops: 0.36, enemies: 4, playerSpeed: 4.4, enemySpeed: 3.72, fright: 6, scatter: 5, chase: 15, tunnel: true },
  { cols: 11, rows: 13, loops: 0.32, enemies: 4, playerSpeed: 4.48, enemySpeed: 3.84, fright: 5.5, scatter: 4.5, chase: 15, tunnel: true },
  { cols: 13, rows: 13, loops: 0.28, enemies: 4, playerSpeed: 4.56, enemySpeed: 4, fright: 5, scatter: 4, chase: 14, tunnel: true },
  { cols: 13, rows: 15, loops: 0.24, enemies: 4, playerSpeed: 4.68, enemySpeed: 4.12, fright: 4.6, scatter: 3.5, chase: 14, tunnel: true },
  { cols: 15, rows: 15, loops: 0.2, enemies: 4, playerSpeed: 4.8, enemySpeed: 4.28, fright: 4.2, scatter: 3, chase: 12, tunnel: true },
  { cols: 15, rows: 17, loops: 0.16, enemies: 4, playerSpeed: 4.88, enemySpeed: 4.44, fright: 3.8, scatter: 2.5, chase: 12, tunnel: true },
]

function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function oddCenter(span: number) {
  const mid = Math.floor(span / 2)
  return mid % 2 === 0 ? mid - 1 : mid
}

function buildMaze(spec: MazeSpec, seed: number): MazeTemplate {
  const width = spec.cols * 2 + 1
  const height = spec.rows * 2 + 1
  const rand = mulberry32(seed)
  const walls = Array<boolean>(width * height).fill(true)
  const key = (x: number, y: number) => y * width + x
  const seen = new Set<number>()
  const stack: Array<{ x: number; y: number }> = [{ x: 1, y: 1 }]
  seen.add(key(1, 1))
  walls[key(1, 1)] = false

  while (stack.length > 0) {
    const current = stack[stack.length - 1]
    const next: Array<{ x: number; y: number }> = []
    for (const step of [
      { x: 2, y: 0 },
      { x: -2, y: 0 },
      { x: 0, y: 2 },
      { x: 0, y: -2 },
    ]) {
      const x = current.x + step.x
      const y = current.y + step.y
      if (x <= 0 || y <= 0 || x >= width - 1 || y >= height - 1) continue
      if (seen.has(key(x, y))) continue
      next.push({ x, y })
    }
    if (next.length === 0) {
      stack.pop()
      continue
    }
    const choice = next[Math.floor(rand() * next.length)]
    walls[key((current.x + choice.x) / 2, (current.y + choice.y) / 2)] = false
    walls[key(choice.x, choice.y)] = false
    seen.add(key(choice.x, choice.y))
    stack.push(choice)
  }

  for (let y = 1; y < height; y += 2) {
    for (let x = 1; x < width; x += 2) {
      for (const step of [
        { x: 2, y: 0 },
        { x: 0, y: 2 },
      ]) {
        const nx = x + step.x
        const ny = y + step.y
        if (nx >= width - 1 || ny >= height - 1) continue
        const between = key(x + step.x / 2, y + step.y / 2)
        if (walls[between] && rand() < spec.loops) walls[between] = false
      }
    }
  }

  const tiles: Cell[] = walls.map((wall) => (wall ? 'wall' : 'pellet'))
  const home = { x: oddCenter(width), y: oddCenter(height) }
  for (let y = home.y - 1; y <= home.y + 1; y += 1) {
    for (let x = home.x - 1; x <= home.x + 1; x += 1) tiles[key(x, y)] = 'empty'
  }
  tiles[key(home.x, home.y - 2)] = 'empty'

  const start = { x: home.x, y: height - 2 }
  if (tiles[key(start.x, start.y)] === 'wall') {
    for (let x = 1; x < width - 1; x += 1) {
      if (tiles[key(x, start.y)] !== 'wall') {
        start.x = x
        break
      }
    }
  }
  tiles[key(start.x, start.y)] = 'empty'

  const tunnelY = spec.tunnel ? 1 : null
  if (tunnelY !== null) {
    tiles[key(0, tunnelY)] = 'empty'
    tiles[key(1, tunnelY)] = tiles[key(1, tunnelY)] === 'wall' ? 'empty' : tiles[key(1, tunnelY)]
    tiles[key(width - 1, tunnelY)] = 'empty'
    tiles[key(width - 2, tunnelY)] = tiles[key(width - 2, tunnelY)] === 'wall' ? 'empty' : tiles[key(width - 2, tunnelY)]
  }

  const corners = [
    { x: 1, y: 1 },
    { x: width - 2, y: 1 },
    { x: 1, y: height - 2 },
    { x: width - 2, y: height - 2 },
  ]
  let powers = 0
  for (const corner of corners) {
    const found = nearestPellet(tiles, width, height, corner.x, corner.y)
    if (found === null) continue
    tiles[found] = 'power'
    powers += 1
  }
  if (powers < 2) {
    for (let index = 0; index < tiles.length && powers < 2; index += 1) {
      if (tiles[index] !== 'pellet') continue
      tiles[index] = 'power'
      powers += 1
    }
  }

  let pellets = 0
  for (const tile of tiles) if (tile === 'pellet' || tile === 'power') pellets += 1

  return { spec, width, height, tiles, start, home, tunnelY, pellets }
}

function nearestPellet(tiles: Cell[], width: number, height: number, sx: number, sy: number) {
  const seen = new Set<number>()
  const queue = [{ x: sx, y: sy }]
  while (queue.length > 0) {
    const current = queue.shift()
    if (!current) break
    if (current.x < 0 || current.y < 0 || current.x >= width || current.y >= height) continue
    const index = current.y * width + current.x
    if (seen.has(index)) continue
    seen.add(index)
    if (tiles[index] === 'pellet') return index
    if (tiles[index] === 'wall') continue
    queue.push(
      { x: current.x + 1, y: current.y },
      { x: current.x - 1, y: current.y },
      { x: current.x, y: current.y + 1 },
      { x: current.x, y: current.y - 1 },
    )
  }
  return null
}

export const mazes: MazeTemplate[] = mazeSpecs.map((spec, index) => buildMaze(spec, 10007 * (index + 1) + 3))
