import { describe, it, expect } from 'vitest'
import { pickQuality } from '../../app/utils/quality'

const base = { gpuTier: 2, reducedMotion: false, saveData: false, inApp: false }

describe('pickQuality', () => {
  it('is off with reduced motion, even on a strong GPU', () => {
    expect(pickQuality({ ...base, gpuTier: 3, reducedMotion: true })).toBe('off')
  })
  it('is off with Save-Data', () => {
    expect(pickQuality({ ...base, gpuTier: 3, saveData: true })).toBe('off')
  })
  it('is low when the GPU could not be detected', () => {
    expect(pickQuality({ ...base, gpuTier: null })).toBe('low')
  })
  it('is off on tier 0 (blocklisted or no WebGL)', () => {
    expect(pickQuality({ ...base, gpuTier: 0 })).toBe('off')
  })
  it('is low on tier 1', () => {
    expect(pickQuality({ ...base, gpuTier: 1 })).toBe('low')
  })
  it('is high on tier 2 in a normal browser', () => {
    expect(pickQuality({ ...base, gpuTier: 2 })).toBe('high')
  })
  it('drops tier 2 to low inside an in-app browser', () => {
    expect(pickQuality({ ...base, gpuTier: 2, inApp: true })).toBe('low')
  })
  it('keeps tier 3 high inside an in-app browser', () => {
    expect(pickQuality({ ...base, gpuTier: 3, inApp: true })).toBe('high')
  })
})
