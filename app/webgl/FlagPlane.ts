import { Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Texture, Vector2 } from 'three'
import { flagFragment, flagVertex } from './shaders/flag'

export type FlagOptions = {
  /** base wave amplitude, 0 = still, 1 = strong */
  strength: number
  /** CSS object-position as 0–1 fractions */
  objectPosition?: { x: number; y: number }
  /** called once the plane has a texture and has been drawn */
  onReady?: () => void
}

const SEGMENTS = { high: [64, 32], low: [24, 12] } as const

/** A WebGL plane that copies the position and size of a DOM image. */
export class FlagPlane {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>
  readonly el: HTMLImageElement
  private readonly opts: FlagOptions
  private ready = false
  private hasTexture = false
  private pointerAmp = 0

  constructor(el: HTMLImageElement, quality: 'high' | 'low', opts: FlagOptions) {
    this.el = el
    this.opts = opts
    const [sx, sy] = SEGMENTS[quality]
    // Upload an ImageBitmap: three.js would size an <img> texture by its CSS size,
    // not its natural size, and the upload fails. Until it is ready the plane is hidden.
    const texture = new Texture()
    texture.colorSpace = SRGBColorSpace
    texture.flipY = false
    createImageBitmap(el, { imageOrientation: 'flipY' })
      .then((bitmap) => {
        texture.image = bitmap
        texture.needsUpdate = true
        this.hasTexture = true
      })
      .catch(() => {})

    this.mesh = new Mesh(
      new PlaneGeometry(1, 1, sx, sy),
      new ShaderMaterial({
        vertexShader: flagVertex,
        fragmentShader: flagFragment,
        transparent: true,
        uniforms: {
          uTexture: { value: texture },
          uTime: { value: 0 },
          uStrength: { value: opts.strength },
          uScrollVel: { value: 0 },
          uPointer: { value: new Vector2(0.5, 0.5) },
          uPointerAmp: { value: 0 },
          uSize: { value: new Vector2(1, 1) },
          uImageSize: { value: new Vector2(el.naturalWidth || 1, el.naturalHeight || 1) },
          uObjectPos: { value: new Vector2(opts.objectPosition?.x ?? 0.5, opts.objectPosition?.y ?? 0.5) },
          uOpacity: { value: 1 },
        },
      }),
    )
    // Plane geometry is centred: shift the mesh's own geometry so scale grows from the centre.
    this.mesh.frustumCulled = false
  }

  /** Called every frame by the stage. Returns whether the plane is on screen. */
  update(time: number, scrollVel: number, viewport: { w: number; h: number }): boolean {
    const r = this.el.getBoundingClientRect()
    const visible = this.hasTexture && r.bottom > -100 && r.top < viewport.h + 100 && r.width > 0
    this.mesh.visible = visible
    if (!visible) return false

    this.mesh.scale.set(r.width, r.height, 1)
    this.mesh.position.set(r.left + r.width / 2 - viewport.w / 2, -(r.top + r.height / 2) + viewport.h / 2, 0)

    const u = this.mesh.material.uniforms
    u.uTime!.value = time
    u.uScrollVel!.value = scrollVel
    ;(u.uSize!.value as Vector2).set(r.width, r.height)
    this.pointerAmp *= 0.95
    u.uPointerAmp!.value = this.pointerAmp
    return true
  }

  /** Pointer in client coordinates; starts a ripple if it is over the plane. */
  poke(clientX: number, clientY: number, force: number) {
    const r = this.el.getBoundingClientRect()
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return
    ;(this.mesh.material.uniforms.uPointer!.value as Vector2).set((clientX - r.left) / r.width, 1 - (clientY - r.top) / r.height)
    this.pointerAmp = Math.min(1, Math.max(this.pointerAmp, force))
  }

  /** The stage calls this after the first frame that drew this plane. */
  markDrawn() {
    if (this.ready || !this.hasTexture) return
    this.ready = true
    this.opts.onReady?.()
  }

  dispose() {
    this.mesh.geometry.dispose()
    const tex = this.mesh.material.uniforms.uTexture!.value as Texture
    ;(tex.image as ImageBitmap | undefined)?.close?.()
    tex.dispose()
    this.mesh.material.dispose()
  }
}
