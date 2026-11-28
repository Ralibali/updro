import { describe, expect, it } from 'vitest'
import { calculateCurrentStep } from '@/lib/buyerProjects'

describe('buyer progress', () => {
  it('does not invent interest or approval from elapsed time', () => {
    const oldProject = { created_at: '2020-01-01', view_count: 100 }
    expect(calculateCurrentStep({ ...oldProject, status: 'active' }, [])).toBe('published')
    expect(calculateCurrentStep({ ...oldProject, status: 'pending' }, [])).toBe('created')
  })
  it('guides accepted offers to agreement and startup before asking for a review', () => {
    expect(calculateCurrentStep({ status: 'closed' }, [{ status: 'accepted' }])).toBe('agreement')
    expect(calculateCurrentStep({ status: 'completed' }, [{ status: 'accepted' }])).toBe('review')
  })
  it('keeps full projects in comparison while offers still await a decision', () => {
    expect(calculateCurrentStep({ status: 'closed' }, [{ status: 'pending' }])).toBe('choosing')
    expect(calculateCurrentStep({ status: 'closed' }, [{ status: 'declined' }])).toBe('closed')
  })
})
