// Verifies that the preview/export crop follows the background bitmap's real
// paint scale. Steam stretches the 1920 px profile background to the window
// width on wide windows while showcases keep their 630/615 px CSS width; the
// editor must sample the narrower profile-px region that lies under the
// showcase, then render it at the showcase's display size.
import { describe, expect, it } from 'vitest'
import { planSlices, projectSlotRect, slotRectFor, isInsideSlot } from '../src/shared/geometry.ts'

const PAINT = 1.326
const SLOT = { x: 150, y: 230, paintScale: PAINT, displayScale: 1 }

const project = {
  target: 'featured',
  showcaseHeight: 420,
  export: { scale: 1 },
}

describe('background-aware slot geometry', () => {
  it('keeps the design layout when the background is painted 1:1', () => {
    const rect = slotRectFor('featured', 420)
    expect(rect.x).toBe(495)
    expect(rect.y).toBe(256)
    expect(rect.w).toBe(630)
    expect(rect.h).toBe(420)
  })

  it('shrinks the profile-px crop by the background paint scale', () => {
    const rect = projectSlotRect(project, SLOT)
    expect(rect.x).toBe(150)
    expect(rect.y).toBe(230)
    expect(rect.w).toBeCloseTo(630 / PAINT, 6)
    expect(rect.h).toBeCloseTo(420 / PAINT, 6)
  })

  it('exports the stretched crop at the showcase file size', () => {
    const [part] = planSlices(project, SLOT)
    expect(part.fileName).toBe('featured')
    expect(part.rect.x).toBe(150)
    expect(part.rect.w).toBeCloseTo(630 / PAINT, 6)
    expect(part.rect.h).toBeCloseTo(420 / PAINT, 6)
    expect(part.outWidth).toBe(630)
    expect(part.outHeight).toBe(420)
    expect(part.scale).toBeCloseTo(PAINT, 6)
  })

  it('scales every slice and 2x output from the same paint scale', () => {
    const artwork = { ...project, target: 'artwork', export: { scale: 2 } }
    const parts = planSlices(artwork, { ...SLOT, y: 256 })
    expect(parts.map((p) => p.outWidth)).toEqual([1012, 200])
    expect(parts.map((p) => p.outHeight)).toEqual([840, 840])
    expect(parts[0].rect.x).toBe(150)
    expect(parts[0].rect.w).toBeCloseTo(506 / PAINT, 6)
    expect(parts[1].rect.x).toBeCloseTo(150 + 515 / PAINT, 6)
    expect(parts[1].rect.w).toBeCloseTo(100 / PAINT, 6)
    expect(parts[0].scale).toBeCloseTo(2 * PAINT, 6)
  })

  it('treats the narrower visible region as the slot bounds', () => {
    const rect = projectSlotRect(project, SLOT)
    expect(isInsideSlot(project, { x: 150, y: 230, w: rect.w, h: rect.h }, SLOT)).toBe(true)
    expect(isInsideSlot(project, { x: 150, y: 230, w: 630, h: rect.h }, SLOT)).toBe(false)
  })
})
