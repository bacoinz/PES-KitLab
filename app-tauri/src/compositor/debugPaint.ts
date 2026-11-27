/**
 * Debug paint: a transparent 2048 px canvas the user paints on in the 2D view (brush / eraser, Debug tools).
 * It is drawn over the finished texture (2D and 3D) so the user can show which texels end up where on the model.
 * Never saved with the kit and never exported to the game; "Limpar" empties it.
 */
let cv: OffscreenCanvas | null = null
let any = false
let ver = 0

export const debugPaint = {
  /** the canvas, or null when nothing has been painted */
  get canvas(): OffscreenCanvas | null { return any ? cv : null },
  /** changes whenever a stroke ends or the canvas is cleared (part of the compositor pass key) */
  get version(): number { return ver },
  stroke(x0: number, y0: number, x1: number, y1: number, color: string, size: number, erase: boolean): void {
    if (!cv) cv = new OffscreenCanvas(2048, 2048)
    const g = cv.getContext('2d')!
    g.save()
    g.globalCompositeOperation = erase ? 'destination-out' : 'source-over'
    g.strokeStyle = g.fillStyle = color
    g.lineWidth = size; g.lineCap = 'round'; g.lineJoin = 'round'
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke()
    g.beginPath(); g.arc(x1, y1, size / 2, 0, Math.PI * 2); g.fill()
    g.restore()
    any = true
  },
  /** a stroke ended: the compositor takes the new canvas */
  commit(): void { ver++ },
  clear(): void { cv = null; any = false; ver++ },
  async png(): Promise<Uint8Array | null> {
    if (!cv || !any) return null
    return new Uint8Array(await (await cv.convertToBlob({ type: 'image/png' })).arrayBuffer())
  }
}
