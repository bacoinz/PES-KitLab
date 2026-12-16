/**
 * Waving corner flag: the game's atlas on a pole and a cloth of the model's size, the cloth bent by a travelling
 * wave. The UVs are the ones measured on the game's cornerflag.fpk.
 */
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Cloth } from '../flag'

const HEIGHT = 0.343, TOP = 1.57, FOOT = -0.067, SEGMENTS = 24
const px = (v: number): number => v / 1024

/** Rewrites a geometry's UVs from its own 0..1 ones. */
function mapUv(geo: THREE.BufferGeometry, f: (u: number, v: number) => [number, number]): THREE.BufferGeometry {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...f(uv.getX(i), uv.getY(i)))
  return geo
}

export function FlagViewer({ atlas, version, cloth, long, background }: { atlas: OffscreenCanvas | null; version: number; cloth: Cloth; long: boolean; background: string | null }): JSX.Element {
  const host = useRef<HTMLDivElement>(null)
  const st = useRef<{ tex: THREE.CanvasTexture; cv: HTMLCanvasElement; scene: THREE.Scene } | null>(null)
  const clothKey = cloth.join() + long
  useEffect(() => {
    const el = host.current!
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(window.devicePixelRatio)
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 30)
    cam.position.set(0.15, 1.45, -1.9)
    const ctl = new OrbitControls(cam, renderer.domElement)
    ctl.target.set(0.2, 1.15, 0)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x556655, 2.2))
    const sun = new THREE.DirectionalLight(0xffffff, 1.2)
    sun.position.set(-1, 2, -2)
    scene.add(sun)
    const cv = document.createElement('canvas')
    cv.width = cv.height = 1024
    const tex = new THREE.CanvasTexture(cv)
    tex.flipY = false
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    const mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8, alphaTest: 0.5 })
    const [x0, y0, x1, y1] = cloth
    // the model's cloth: the long pennant's is wider than the common one
    const width = long ? 0.594 : 0.406
    // the pole is at the cloth's right edge of the atlas (u1): seen from -z, pole on the right, it reads as in the file
    const flag = mapUv(new THREE.PlaneGeometry(width, HEIGHT, SEGMENTS, SEGMENTS), (u, v) => [px(x1 - u * (x1 - x0)), px(y0 + (1 - v) * (y1 - y0))])
    flag.translate(width / 2 + 0.015, TOP - HEIGHT / 2, 0)
    const rest = Float32Array.from(flag.getAttribute('position').array)
    scene.add(new THREE.Mesh(flag, mat))
    // the pole: the part behind the cloth is the column of the atlas, the part below it the horizontal strip
    const split = TOP - HEIGHT
    const upper = mapUv(new THREE.CylinderGeometry(0.015, 0.015, HEIGHT, 20, 1, true), (u, v) => [px(910 + u * 112), px((1 - v) * 768)])
    upper.translate(0, split + HEIGHT / 2, 0)
    const lower = mapUv(new THREE.CylinderGeometry(0.015, 0.015, split - FOOT, 20, 1, true), (u, v) => [px(234 + (1 - v) * 666), px(787 + u * 216)])
    lower.translate(0, (split + FOOT) / 2, 0)
    // the game's cap is a low dome that only uses the disc of the atlas, not the square around it
    const cap = mapUv(new THREE.SphereGeometry(0.019, 24, 10), (u, v) => [px(116 + Math.cos(u * 2 * Math.PI) * (1 - v) * 70), px(896 + Math.sin(u * 2 * Math.PI) * (1 - v) * 70)])
    cap.scale(1, 0.45, 1)
    cap.translate(0, TOP, 0)
    for (const g of [upper, lower, cap]) scene.add(new THREE.Mesh(g, mat))
    const grass = new THREE.Mesh(new THREE.CircleGeometry(0.6, 40), new THREE.MeshStandardMaterial({ color: 0x2f6b3a, roughness: 1 }))
    grass.rotation.x = -Math.PI / 2
    scene.add(grass)

    const size = (): void => { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix() }
    const ro = new ResizeObserver(size)
    ro.observe(el)
    size()
    const pos = flag.getAttribute('position') as THREE.BufferAttribute
    let raf = 0
    const frame = (ms: number): void => {
      const t = ms / 1000
      for (let i = 0; i < pos.count; i++) {
        const x = rest[i * 3], y = rest[i * 3 + 1], k = (x - 0.015) / width // 0 at the pole, 1 at the far end
        pos.setXYZ(i, x - 0.02 * k * k, y - 0.03 * k * k + 0.008 * k * Math.sin(x * 16 - t * 4), 0.06 * k * Math.sin(x * 15 - t * 6 + y * 6) + 0.02 * k * Math.sin(x * 31 - t * 9))
      }
      pos.needsUpdate = true
      flag.computeVertexNormals()
      ctl.update()
      renderer.render(scene, cam)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    st.current = { tex, cv, scene }
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      ctl.dispose()
      for (const o of scene.children) if (o instanceof THREE.Mesh) o.geometry.dispose()
      tex.dispose(); mat.dispose(); renderer.dispose()
      renderer.domElement.remove()
      st.current = null
    }
  }, [clothKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const s = st.current
    if (!s || !atlas) return
    const g = s.cv.getContext('2d')!
    g.clearRect(0, 0, 1024, 1024) // the cut parts of a shape are transparent: nothing of the last one may stay
    g.drawImage(atlas, 0, 0)
    s.tex.needsUpdate = true
  }, [atlas, version, clothKey])
  useEffect(() => { if (st.current) st.current.scene.background = background ? new THREE.Color(background) : null }, [background, clothKey])
  return <div ref={host} style={{ position: 'absolute', inset: 0 }} />
}
