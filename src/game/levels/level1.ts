import type { LevelData } from './types'

/**
 * Level 1 běží podél +X.
 * Start (vrch 0.5) → schodek (vrch 1.6) → římsa → mezera 3.2 →
 * nástup → pohyblivá plošina přes mezeru 6.2 → cíl.
 * Pád do řeky (hladina kolem y = -1.4) spustí potopení a pak restart.
 */
export const level1: LevelData = {
  id: 'level-1',
  spawn: [0, 2.2, 0],
  fallY: -1.15,
  platforms: [
    {
      id: 'start',
      position: [0, 0, 0],
      size: [10, 1, 6.5],
      color: '#8d949e',
    },
    {
      id: 'step',
      position: [5.5, 0.55, 0],
      size: [2.6, 2.1, 5],
      color: '#b8893c',
    },
    {
      id: 'ledge',
      position: [9.9, 1.1, 0],
      size: [7, 1, 5],
      color: '#6d8ea6',
    },
    {
      id: 'landing',
      position: [19.7, 1.1, 0],
      size: [5.6, 1, 5],
      color: '#8d949e',
    },
    {
      id: 'approach',
      position: [25.1, 1.1, 0],
      size: [5.6, 1, 5],
      color: '#5c6678',
    },
    {
      id: 'finish',
      position: [37.5, 1.1, 0],
      size: [6.8, 1, 6],
      color: '#b7a56c',
    },
  ],
  movingPlatforms: [
    {
      id: 'mover',
      position: [31, 1.32, 0],
      size: [3.4, 0.56, 4.2],
      color: '#b86a48',
      axis: 'x',
      amplitude: 1.85,
      speed: 1.15,
    },
  ],
  stars: [
    { id: 'star-step', position: [5.5, 2.55, 0] },
    { id: 'star-gap', position: [15, 3.15, 0] },
    { id: 'star-move', position: [31, 2.75, 0] },
  ],
  goal: { position: [39.6, 1.6, 0] },
  water: { center: [18, 0], size: [74, 24] },
}
