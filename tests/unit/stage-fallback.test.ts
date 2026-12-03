import { describe, it, expect } from 'vitest'
import { Stage } from '../../app/webgl/Stage'

describe('Stage.create', () => {
  it('returns null when the canvas cannot provide a WebGL context', () => {
    const canvas = { getContext: () => null } as unknown as HTMLCanvasElement
    expect(Stage.create(canvas, 'high')).toBeNull()
  })
})
