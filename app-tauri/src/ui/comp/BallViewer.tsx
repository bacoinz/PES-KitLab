/** A ball in 3D: drag to turn it; let go while moving and it keeps spinning, until grabbed again. */
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

export function BallViewer({ folder, title, onClose }: { folder: string; title: string; onClose: () => void }): JSX.Element {
  const host = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'load' | 'ok' | string>('load')

  useEffect(() => {
    const el = host.current!
    let alive = true
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.setSize(el.clientWidth, el.clientHeight)
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, el.clientWidth / el.clientHeight, 0.1, 100)
    camera.position.z = 4.6
    scene.add(new THREE.HemisphereLight(0xffffff, 0x555566, 2.2))
    const sun = new THREE.DirectionalLight(0xffffff, 1.4)
    sun.position.set(2, 3, 4)
    scene.add(sun)
    const ball = new THREE.Group()
    scene.add(ball)

    window.kc.ballModel(folder).then(async (m) => {
      const map = await new THREE.TextureLoader().loadAsync(m.texture)
      if (!alive) return
      map.flipY = false
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = 8
      const material = new THREE.MeshStandardMaterial({ map, roughness: 0.45, side: THREE.DoubleSide })
      const all = new THREE.Group()
      for (const d of m.meshes) {
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.Float32BufferAttribute(d.positions, 3))
        g.setAttribute('uv', new THREE.Float32BufferAttribute(d.uvs, 2))
        g.setIndex(d.indices)
        if (d.normals) g.setAttribute('normal', new THREE.Float32BufferAttribute(d.normals, 3))
        else g.computeVertexNormals()
        all.add(new THREE.Mesh(g, material))
      }
      // whatever size the model is, it spins about its middle and fills the view
      const box = new THREE.Box3().setFromObject(all)
      const k = 2 / Math.max(...box.getSize(new THREE.Vector3()).toArray())
      all.scale.setScalar(k)
      all.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-k)
      ball.add(all)
      setState('ok')
    }).catch((e) => { if (alive) setState(String((e as Error)?.message ?? e)) })

    // the spin: radians a second about the screen's axes
    const spin = new THREE.Vector2()
    const turn = (x: number, y: number): void => {
      const angle = Math.hypot(x, y)
      if (angle) ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x / angle, y / angle, 0), angle))
    }
    let held: { x: number; y: number; t: number } | null = null
    const down = (e: PointerEvent): void => { el.setPointerCapture(e.pointerId); held = { x: e.clientX, y: e.clientY, t: e.timeStamp }; spin.set(0, 0) }
    const move = (e: PointerEvent): void => {
      if (!held) return
      const x = (e.clientY - held.y) * 0.01, y = (e.clientX - held.x) * 0.01
      const dt = Math.max(0.008, (e.timeStamp - held.t) / 1000)
      turn(x, y)
      spin.set(x / dt, y / dt).clampLength(0, 40)
      held = { x: e.clientX, y: e.clientY, t: e.timeStamp }
    }
    const up = (e: PointerEvent): void => {
      // a pointer that stopped before letting go sets the ball down
      if (held && e.timeStamp - held.t > 80) spin.set(0, 0)
      held = null
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)

    const clock = new THREE.Clock()
    renderer.setAnimationLoop(() => {
      const dt = Math.min(0.05, clock.getDelta())
      if (!held) turn(spin.x * dt, spin.y * dt)
      renderer.render(scene, camera)
    })
    const key = (e: KeyboardEvent): void => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    return () => {
      alive = false
      window.removeEventListener('keydown', key)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      renderer.setAnimationLoop(null)
      scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose() } })
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [folder])

  return (
    <div className="modal-bg" onPointerDown={onClose}>
      <div className="modal ball-modal" role="dialog" aria-label="Bola em 3D" onPointerDown={(e) => e.stopPropagation()}>
        <div className="modal-head"><b data-notr>{title}</b><div className="grow" /><button className="btn ghost" title="Fechar" aria-label="Fechar" onClick={onClose}>✕</button></div>
        <div ref={host} className="ball-view" />
        <div className="muted small ball-hint">{state === 'load' ? 'A ler a bola…' : state === 'ok' ? 'Arrasta para rodar. Atira a bola para a pôr a girar.' : state}</div>
      </div>
    </div>
  )
}
