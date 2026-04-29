import { describe, it, expect } from 'vitest'
import { normalize } from './loader'

const sample = [{
  usage: { audio: 10, sd: 20, hd: 0, 'full-hd': 5, '2k': 0, '2k-plus': 0 },
  realtimeViewerUsage: { audio: 0, sd: 1, hd: 0, 'full-hd': 0, '2k': 2, '2k-plus': 0 },
  totalUsage: 35,
  email: 'a@x.com',
  accountTier: 'Free',
  userId: { $oid: 'u1' },
  year: 2025, month: 10,
}]

describe('normalize', () => {
  it('maps raw quality keys to internal keys', () => {
    const [r] = normalize(sample as any)
    expect(r.pub).toEqual({ audio: 10, sd: 20, hd: 0, fullHd: 5, k2: 0, k2plus: 0 })
    expect(r.view).toEqual({ audio: 0, sd: 1, hd: 0, fullHd: 0, k2: 2, k2plus: 0 })
  })
  it('computes totals', () => {
    const [r] = normalize(sample as any)
    expect(r.pubTotal).toBe(35)
    expect(r.viewTotal).toBe(3)
    expect(r.total).toBe(38)
  })
  it('produces sortable ym', () => {
    const [r] = normalize(sample as any)
    expect(r.ym).toBe('2025-10')
  })
  it('extracts userId and tier', () => {
    const [r] = normalize(sample as any)
    expect(r.userId).toBe('u1')
    expect(r.tier).toBe('Free')
  })
  it('treats missing buckets as 0', () => {
    const partial = [{ ...sample[0], usage: { audio: 5 }, realtimeViewerUsage: {}, totalUsage: undefined }]
    const [r] = normalize(partial as any)
    expect(r.pub.sd).toBe(0)
    expect(r.viewTotal).toBe(0)
    expect(r.pubTotal).toBe(5)
  })
})
