/**
 * The boards as the game shows them: seen from above, each side in a line at the real proportion, the video that
 * feeds them and the player. Click a board to pick its panel; drag one onto another to swap; drop a panel on one.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { ALL, FAR, GOAL, LEN, VIEW, atlas, duration, position, renderAtlas, shown, sourceShots, type AbDesign, type Shown } from './abModel'

const S = 10
const LINES: [string, number, number][] = [['Lateral', 0, FAR], ['Baliza direita', FAR, GOAL], ['Baliza esquerda', FAR + GOAL, GOAL]]
const clock = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor((t * 10) % 10)}`

export function AbPreviewView({ children, d, sel, tick, redraw, video, strip, pick, swap, place }: {
  /** shown over the middle of the pitch (the panel being edited) */
  children?: React.ReactNode
  d: AbDesign; sel: number; tick: number; redraw: () => void
  /** data URL of the video (video adboards) */
  video: string | null
  /** show the whole video under the preview */
  strip: boolean
  pick: (board: number) => void; swap: (a: number, b: number) => void; place: (board: number, panel: number) => void
}): JSX.Element {
  const stadium = useRef<HTMLCanvasElement>(null)
  const lines = useRef<(HTMLCanvasElement | null)[]>([])
  const film = useRef<HTMLVideoElement>(null)
  const frame = useRef(document.createElement('canvas'))
  const from = useRef<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [filmSecs, setFilmSecs] = useState(1)
  const boards = useMemo(() => shown(d), [d])
  const plan = useMemo(() => (d.kind === 'video' ? null : atlas(d)), [d])
  const pictures = useMemo(() => (plan ? sourceShots(d, plan, redraw) : []), [d, plan, tick, redraw])
  const work = useRef<HTMLCanvasElement[]>([])
  const total = d.kind === 'video' ? filmSecs : duration(d)

  const paint = (time: number): void => {
    let src: CanvasImageSource | null = null, W = 0, H = 0
    if (d.kind === 'video') {
      const v = film.current
      if (v && v.readyState >= 2) { src = v; W = v.videoWidth; H = v.videoHeight }
    } else if (plan) {
      renderAtlas(d, plan, time, pictures, frame.current, work.current)
      src = frame.current; W = frame.current.width; H = frame.current.height
    }
    const board = (ctx: CanvasRenderingContext2D, b: Shown, x: number, y: number, w: number, h: number, mark: number): void => {
      if (src) ctx.drawImage(src, b.uv[0] * W, b.uv[1] * H, b.uv[2] * W, b.uv[3] * H, x, y, w, h)
      else { ctx.fillStyle = '#333'; ctx.fillRect(x, y, w, h) }
      const on = b.panels.includes(sel)
      ctx.strokeStyle = on ? '#ffd400' : '#00000088'; ctx.lineWidth = (on ? 3 : 1) * mark
      ctx.strokeRect(x, y, w, h)
    }
    const ctx = stadium.current?.getContext('2d')
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, VIEW.w * S, VIEW.h * S)
      ctx.setTransform(S, 0, 0, S, -VIEW.x0 * S, -VIEW.z0 * S)
      ctx.fillStyle = '#1f5c33'; ctx.fillRect(-56, -36, 112, 72)
      ctx.strokeStyle = '#ffffff99'; ctx.lineWidth = 0.25
      ctx.strokeRect(-52.5, -34, 105, 68)
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 34); ctx.stroke()
      ctx.beginPath(); ctx.arc(0, 0, 9.15, 0, Math.PI * 2); ctx.stroke()
      for (const x of [-52.5, 36]) ctx.strokeRect(x, -20.15, 16.5, 40.3)
      for (const b of boards) {
        ctx.save()
        ctx.translate(b.x, b.z); ctx.rotate(b.rot)
        board(ctx, b, -LEN / 2, -VIEW.depth / 2, LEN, VIEW.depth, 1 / S)
        ctx.restore()
      }
    }
    LINES.forEach(([, first, n], k) => {
      const c = lines.current[k]?.getContext('2d')
      // the right goal's boards run towards the camera: seen from the pitch they read in this order
      if (c) for (let j = 0; j < n; j++) board(c, boards[first + j], (first >= FAR + GOAL ? n - 1 - j : j) * 192, 0, 192, 36, 1)
    })
  }
  const paintRef = useRef(paint)
  paintRef.current = paint

  useEffect(() => { paintRef.current(t) })
  // the boards follow every frame the video presents (first load and seeks included)
  useEffect(() => {
    const v = film.current
    if (!v) return
    let id = 0
    const on = (): void => { paintRef.current(v.currentTime); id = v.requestVideoFrameCallback(on) }
    id = v.requestVideoFrameCallback(on)
    return () => v.cancelVideoFrameCallback(id)
  }, [video, d.kind])
  useEffect(() => {
    if (!playing) { film.current?.pause(); return }
    void film.current?.play()
    let raf = 0
    let last = performance.now()
    const step = (now: number): void => {
      const dt = (now - last) / 1000
      last = now
      setT((x) => (film.current ? film.current.currentTime : (x + dt) % total))
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, total, video])

  const seek = (v: number): void => { setT(v); if (film.current) film.current.currentTime = v }
  const hitStadium = (e: { clientX: number; clientY: number }): number | null => {
    const r = stadium.current!.getBoundingClientRect()
    const x = VIEW.x0 + ((e.clientX - r.left) / r.width) * VIEW.w, z = VIEW.z0 + ((e.clientY - r.top) / r.height) * VIEW.h
    return ALL.find((i) => {
      const p = position(i)
      // boards are thin on screen: the hit area is a bit deeper
      const [w, h] = p.rot ? [3, LEN] : [LEN, 3]
      return Math.abs(x - p.x) <= w / 2 && Math.abs(z - p.z) <= h / 2
    }) ?? null
  }
  const hitLine = (e: { clientX: number; currentTarget: EventTarget }, first: number, n: number): number => {
    const r = (e.currentTarget as HTMLCanvasElement).getBoundingClientRect()
    const j = Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)))
    return first + (first >= FAR + GOAL ? n - 1 - j : j)
  }
  const handlers = (hit: (e: React.PointerEvent | React.DragEvent) => number | null) => ({
    onPointerDown: (e: React.PointerEvent) => { const b = hit(e); from.current = b; if (b != null) pick(b) },
    onPointerUp: (e: React.PointerEvent) => { const b = hit(e); if (from.current != null && b != null) swap(from.current, b); from.current = null },
    onDragOver: (e: React.DragEvent) => { if (e.dataTransfer.types.includes('text/ab-panel')) e.preventDefault() },
    onDrop: (e: React.DragEvent) => { const p = e.dataTransfer.getData('text/ab-panel'), b = hit(e); if (p && b != null) { e.preventDefault(); place(b, Number(p)) } }
  })

  return (
    <>
      <div className="ab-stage">
      <div className="ab-field">
        <canvas ref={stadium} className="ab-stadium" width={VIEW.w * S} height={VIEW.h * S} {...handlers(hitStadium)} />
        {children && <div className="ab-overlay">{children}</div>}
      </div>
      <div className="ab-lines">
        {LINES.map(([label, first, n], k) => (
          <div key={label} className="ab-line">
            <span className="muted small">{label}</span>
            <div className="ab-scroll"><canvas ref={(c) => { lines.current[k] = c }} width={n * 192} height={36} {...handlers((e) => hitLine(e, first, n))} /></div>
          </div>
        ))}
      </div>
      </div>
      {d.kind === 'video' && video && (
        <video ref={film} className={'ab-film' + (strip ? '' : ' off')} src={video} muted loop playsInline
          onLoadedMetadata={(e) => setFilmSecs(e.currentTarget.duration || 1)} onLoadedData={() => paintRef.current(0)} onSeeked={() => paintRef.current(t)} onCanPlay={() => paintRef.current(t)} />
      )}
      {d.kind !== 'static' && (
        <div className="ab-player">
          <button className="btn small" onClick={() => setPlaying((v) => !v)}>{playing ? 'Parar' : 'Reproduzir'}</button>
          <input type="range" min={0} max={total} step={0.05} value={Math.min(t, total)} aria-label="Momento do vídeo" onChange={(e) => seek(Number(e.target.value))} />
          <span className="muted small" data-notr>{clock(t)} / {clock(total)}</span>
        </div>
      )}
    </>
  )
}
