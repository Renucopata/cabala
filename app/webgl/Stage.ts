import { PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { FlagPlane, type FlagOptions } from './FlagPlane'

const DPR_CAP = { high: 2, low: 1.5 } as const
const CAMERA_Z = 800

/**
 * One persistent full-viewport canvas behind the page. Planes follow DOM
 * images; the DOM stays the source of truth for layout and content.
 */
export class Stage {
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(45, 1, 10, 3000)
  private readonly planes = new Set<FlagPlane>()
  private viewport = { w: 1, h: 1 }
  private scrollVel = 0
  private destroyed = false
  onLost?: () => void

  static create(canvas: HTMLCanvasElement, quality: 'high' | 'low'): Stage | null {
    const attrs = { alpha: true, antialias: quality === 'high', premultipliedAlpha: true, powerPreference: 'high-performance' as const }
    const gl = canvas.getContext('webgl2', attrs) ?? canvas.getContext('webgl', attrs)
    if (!gl) return null
    try {
      return new Stage(canvas, gl as WebGL2RenderingContext, quality)
    } catch {
      return null
    }
  }

  private constructor(private readonly canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, readonly quality: 'high' | 'low') {
    this.renderer = new WebGLRenderer({ canvas, context: gl })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, DPR_CAP[quality]))
    this.camera.position.z = CAMERA_Z
    this.resize()
    canvas.addEventListener('webglcontextlost', this.handleLost)
  }

  /** Match the viewport; the camera is set up so 1 world unit = 1 CSS pixel at z = 0. */
  resize() {
    this.viewport = { w: window.innerWidth, h: window.innerHeight }
    this.renderer.setSize(this.viewport.w, this.viewport.h, false)
    this.camera.aspect = this.viewport.w / this.viewport.h
    this.camera.fov = (2 * Math.atan(this.viewport.h / 2 / CAMERA_Z) * 180) / Math.PI
    this.camera.updateProjectionMatrix()
  }

  add(el: HTMLImageElement, opts: FlagOptions): FlagPlane {
    const plane = new FlagPlane(el, this.quality, opts)
    this.planes.add(plane)
    this.scene.add(plane.mesh)
    return plane
  }

  remove(plane: FlagPlane) {
    this.planes.delete(plane)
    this.scene.remove(plane.mesh)
    plane.dispose()
  }

  setScrollVelocity(v: number) {
    this.scrollVel = v
  }

  poke(clientX: number, clientY: number, force = 1) {
    for (const p of this.planes) p.poke(clientX, clientY, force)
  }

  /** Seconds since start. */
  render(time: number) {
    if (this.destroyed) return
    const drawn: FlagPlane[] = []
    for (const p of this.planes) if (p.update(time, this.scrollVel, this.viewport)) drawn.push(p)
    this.renderer.render(this.scene, this.camera)
    for (const p of drawn) p.markDrawn()
  }

  destroy() {
    if (this.destroyed) return
    this.destroyed = true
    this.canvas.removeEventListener('webglcontextlost', this.handleLost)
    for (const p of [...this.planes]) this.remove(p)
    this.renderer.dispose()
  }

  private handleLost = (e: Event) => {
    e.preventDefault()
    this.onLost?.()
  }
}
