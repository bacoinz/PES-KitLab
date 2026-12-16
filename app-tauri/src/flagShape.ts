/** in the 2048² kit texture: the middle of the shirt front, with the proportions of the cloth (880 × 743) */
export const FLAG_WINDOW = { x: 704, y: 1080, w: 640, h: 542 }
export type Cloth = [number, number, number, number]
/** the cloth in the game's 1024² atlas */
export const COMMON_CLOTH: Cloth = [14, 9, 894, 752]

/** Outlines of the flag shapes, as fractions of the cloth: x 0 = the free end, 1 = the pole; y 0 = top. */
import type { FlagShape } from './model/design'

export const FLAG_SHAPES: { id: FlagShape; label: string; cx: number; pts: [number, number][] }[] = [
  { id: 'rect', label: 'Retangular', cx: 0.5, pts: [[0, 0], [1, 0], [1, 1], [0, 1]] },
  { id: 'square', label: 'Quadrada', cx: 0.63, pts: [[0.26, 0], [1, 0], [1, 1], [0.26, 1]] },
  // the long pennant uses the pack's longer model (Aston Villa / Cardiff)
  { id: 'tri1', label: 'Triangular 1 (comprida)', cx: 0.667, pts: [[1, 0.065], [1, 0.935], [0, 0.5]] },
  { id: 'tri2', label: 'Triangular 2 (curta)', cx: 0.667, pts: [[1, 0], [1, 1], [0, 0.5]] }
]

/** The outline of a shape as a path in the box x, y, w, h. */
export function shapePath(g: CanvasPath, shape: FlagShape, x: number, y: number, w: number, h: number): void {
  const pts = (FLAG_SHAPES.find((s) => s.id === shape) ?? FLAG_SHAPES[0]).pts
  pts.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](x + px * w, y + py * h))
  g.closePath()
}
