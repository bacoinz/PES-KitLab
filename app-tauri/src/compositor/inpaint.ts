/**
 * Content-aware fill (PatchMatch inpainting, as in Wexler et al. / Barnes et al.): the hole is filled with patches copied from the
 * pixels around it. Coarse to fine: the hole is solved on a small copy of the picture first (onion-peel start), then refined at every
 * finer level by repeating "find the most similar patch outside the hole" (PatchMatch) and "every hole pixel takes the mean of the
 * patches that cover it". Deterministic (seeded), so the same selection always gives the same result.
 */
interface Lv { w: number; h: number; d: Uint8ClampedArray; hole: Uint8Array }

const mulberry = (seed: number): (() => number) => {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** Half size; a pixel is a hole only when its whole 2x2 block is, and the others average the valid pixels of the block. */
function down(a: Lv): Lv {
  const w = Math.max(1, a.w >> 1), h = Math.max(1, a.h >> 1)
  const d = new Uint8ClampedArray(w * h * 4), hole = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let n = 0, r = 0, g = 0, b = 0, al = 0
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const sx = Math.min(a.w - 1, x * 2 + dx), sy = Math.min(a.h - 1, y * 2 + dy), i = sy * a.w + sx
      if (a.hole[i]) continue
      n++; r += a.d[i * 4]; g += a.d[i * 4 + 1]; b += a.d[i * 4 + 2]; al += a.d[i * 4 + 3]
    }
    const o = y * w + x
    if (!n) { hole[o] = 1; continue }
    d[o * 4] = r / n; d[o * 4 + 1] = g / n; d[o * 4 + 2] = b / n; d[o * 4 + 3] = al / n
  }
  return { w, h, d, hole }
}

/** Start for the coarsest level: the hole grows in from its border, each ring taking the mean of the pixels next to it. */
function peel(a: Lv): void {
  const { w, h, d, hole } = a
  const done = new Uint8Array(w * h)
  let left = 0
  for (let i = 0; i < w * h; i++) { if (hole[i]) left++; else done[i] = 1 }
  if (left === w * h) return
  while (left > 0) {
    const set: [number, number, number, number, number][] = []
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (done[i]) continue
      let n = 0, r = 0, g = 0, b = 0, al = 0
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
        if (j < 0 || !done[j]) continue
        n++; r += d[j * 4]; g += d[j * 4 + 1]; b += d[j * 4 + 2]; al += d[j * 4 + 3]
      }
      if (n) set.push([i, r / n, g / n, b / n, al / n])
    }
    if (!set.length) break
    for (const [i, r, g, b, al] of set) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = al; done[i] = 1; left-- }
  }
}

/** `iters` rounds of PatchMatch (patches of (2r+1)² px) + voting on one level. */
function refine(a: Lv, iters: number, r: number, rnd: () => number): void {
  const { w, h, d, hole } = a
  const targets: number[] = []
  for (let i = 0; i < w * h; i++) if (hole[i]) targets.push(i)
  if (!targets.length) return
  // valid source centres: the whole patch lies inside the picture and touches no hole pixel
  const iw = w + 1
  const sum = new Int32Array(iw * (h + 1))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) sum[(y + 1) * iw + x + 1] = hole[y * w + x] + sum[y * iw + x + 1] + sum[(y + 1) * iw + x] - sum[y * iw + x]
  const srcOK = new Uint8Array(w * h)
  const srcList: number[] = []
  for (let y = r; y < h - r; y++) for (let x = r; x < w - r; x++) {
    const c = sum[(y + r + 1) * iw + x + r + 1] - sum[(y - r) * iw + x + r + 1] - sum[(y + r + 1) * iw + x - r] + sum[(y - r) * iw + x - r]
    if (!c) { srcOK[y * w + x] = 1; srcList.push(y * w + x) }
  }
  if (!srcList.length) return

  const nnf = new Int32Array(w * h), cost = new Float32Array(w * h)
  const ssd = (px: number, py: number, s: number, limit: number): number => {
    const sx = s % w, sy = (s / w) | 0
    let t = 0
    for (let dy = -r; dy <= r; dy++) {
      const ty = Math.min(h - 1, Math.max(0, py + dy)), so = (sy + dy) * w + sx
      for (let dx = -r; dx <= r; dx++) {
        const tx = Math.min(w - 1, Math.max(0, px + dx)), to = (ty * w + tx) * 4, sp = (so + dx) * 4
        const e0 = d[to] - d[sp], e1 = d[to + 1] - d[sp + 1], e2 = d[to + 2] - d[sp + 2]
        t += e0 * e0 + e1 * e1 + e2 * e2
      }
      if (t > limit) return t
    }
    return t
  }
  for (const i of targets) { nnf[i] = srcList[Math.floor(rnd() * srcList.length)]; cost[i] = ssd(i % w, (i / w) | 0, nnf[i], Infinity) }

  const acc = new Float32Array(w * h * 4), cnt = new Uint16Array(w * h)
  for (let it = 0; it < iters; it++) {
    const fwd = it % 2 === 0, dir = fwd ? -1 : 1
    for (let k = 0; k < targets.length; k++) {
      const i = targets[fwd ? k : targets.length - 1 - k], x = i % w, y = (i / w) | 0
      // propagation: the match of the neighbour already seen, shifted by one pixel
      const nx = x + dir, ny = y + dir
      if (nx >= 0 && nx < w && hole[y * w + nx]) {
        const s = nnf[y * w + nx], sx = (s % w) - dir, sy = (s / w) | 0
        if (sx >= 0 && sx < w && srcOK[sy * w + sx]) { const c = ssd(x, y, sy * w + sx, cost[i]); if (c < cost[i]) { cost[i] = c; nnf[i] = sy * w + sx } }
      }
      if (ny >= 0 && ny < h && hole[ny * w + x]) {
        const s = nnf[ny * w + x], sx = s % w, sy = ((s / w) | 0) - dir
        if (sy >= 0 && sy < h && srcOK[sy * w + sx]) { const c = ssd(x, y, sy * w + sx, cost[i]); if (c < cost[i]) { cost[i] = c; nnf[i] = sy * w + sx } }
      }
      // random search around the best match, the radius halving down to one pixel
      const bx = nnf[i] % w, by = (nnf[i] / w) | 0
      for (let rad = Math.max(w, h); rad >= 1; rad >>= 1) {
        const sx = bx + Math.round((rnd() * 2 - 1) * rad), sy = by + Math.round((rnd() * 2 - 1) * rad)
        if (sx < r || sx >= w - r || sy < r || sy >= h - r || !srcOK[sy * w + sx]) continue
        const c = ssd(x, y, sy * w + sx, cost[i]); if (c < cost[i]) { cost[i] = c; nnf[i] = sy * w + sx }
      }
    }
    // voting: every hole pixel takes the mean of what the patches covering it say
    acc.fill(0); cnt.fill(0)
    for (const i of targets) {
      const x = i % w, y = (i / w) | 0, sx = nnf[i] % w, sy = (nnf[i] / w) | 0
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const qx = x + dx, qy = y + dy
        if (qx < 0 || qx >= w || qy < 0 || qy >= h || !hole[qy * w + qx]) continue
        const q = qy * w + qx, sp = ((sy + dy) * w + sx + dx) * 4
        acc[q * 4] += d[sp]; acc[q * 4 + 1] += d[sp + 1]; acc[q * 4 + 2] += d[sp + 2]; acc[q * 4 + 3] += d[sp + 3]; cnt[q]++
      }
    }
    for (const i of targets) if (cnt[i]) { d[i * 4] = acc[i * 4] / cnt[i]; d[i * 4 + 1] = acc[i * 4 + 1] / cnt[i]; d[i * 4 + 2] = acc[i * 4 + 2] / cnt[i]; d[i * 4 + 3] = acc[i * 4 + 3] / cnt[i] }
  }
}

/** Fills the rectangle `[x0, y0, x1, y1]` of `g` (2048-px canvas) from the pixels around it; returns what it wrote. */
export function inpaintRect(g: OffscreenCanvasRenderingContext2D, rect: [number, number, number, number], W: number, H: number): { x: number; y: number; img: ImageData } | null {
  const [rx0, ry0, rx1, ry1] = rect.map(Math.round)
  const rw = rx1 - rx0, rh = ry1 - ry0
  if (rw <= 2 || rh <= 2) return null
  const m = Math.max(40, Math.round(Math.max(rw, rh) * 0.8))
  const cx0 = Math.max(0, rx0 - m), cy0 = Math.max(0, ry0 - m), cx1 = Math.min(W, rx1 + m), cy1 = Math.min(H, ry1 + m)
  const cw = cx1 - cx0, ch = cy1 - cy0
  const img = g.getImageData(cx0, cy0, cw, ch)
  const hole = new Uint8Array(cw * ch)
  for (let y = Math.max(ry0, cy0); y < Math.min(ry1, cy1); y++) for (let x = Math.max(rx0, cx0); x < Math.min(rx1, cx1); x++) hole[(y - cy0) * cw + x - cx0] = 1
  const levels: Lv[] = [{ w: cw, h: ch, d: img.data, hole }]
  for (let big = Math.max(rw, rh); big > 40 && Math.min(levels[levels.length - 1].w, levels[levels.length - 1].h) > 64; big /= 2) levels.push(down(levels[levels.length - 1]))
  const rnd = mulberry(rx0 * 73856093 ^ ry0 * 19349663 ^ rw * 83492791 ^ rh * 2654435761)
  const top = levels.length - 1
  peel(levels[top])
  refine(levels[top], 6, 3, rnd)
  for (let k = top - 1; k >= 0; k--) {
    const f = levels[k], c = levels[k + 1]
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      const i = y * f.w + x
      if (!f.hole[i]) continue
      const j = Math.min(c.h - 1, y >> 1) * c.w + Math.min(c.w - 1, x >> 1)
      f.d[i * 4] = c.d[j * 4]; f.d[i * 4 + 1] = c.d[j * 4 + 1]; f.d[i * 4 + 2] = c.d[j * 4 + 2]; f.d[i * 4 + 3] = c.d[j * 4 + 3]
    }
    refine(f, k === 0 ? 3 : 4, k === 0 ? 2 : 3, rnd)
  }
  g.putImageData(img, cx0, cy0)
  return { x: cx0, y: cy0, img }
}
