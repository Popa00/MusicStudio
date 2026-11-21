import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../../project/factory'
import { setSwing } from '../../project/ops/song'
import { projectSummary } from './projectSummary'

const NO_FOCUS = { trackId: null, patternId: null }

describe('projectSummary: swing', () => {
  it('con swing 0 dice che il ritmo è dritto', () => {
    expect(projectSummary(createEmptyProject(), NO_FOCUS)).toContain('Swing: no (ritmo dritto).')
  })
  it('con swing 0,3 sugli ottavi lo descrive in percentuale', () => {
    const p = setSwing(createEmptyProject(), { amount: 0.3, grid: 8 })
    expect(projectSummary(p, NO_FOCUS)).toContain('Swing: 30% su 1/8.')
  })
  it('con swing sui sedicesimi dice 1/16', () => {
    const p = setSwing(createEmptyProject(), { amount: 0.2, grid: 16 })
    expect(projectSummary(p, NO_FOCUS)).toContain('Swing: 20% su 1/16.')
  })
})
