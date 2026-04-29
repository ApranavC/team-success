export const QUALITIES = ['audio', 'sd', 'hd', 'fullHd', 'k2', 'k2plus'] as const
export type Quality = typeof QUALITIES[number]

export const RAW_TO_QUALITY: Record<string, Quality> = {
  audio: 'audio', sd: 'sd', hd: 'hd',
  'full-hd': 'fullHd', '2k': 'k2', '2k-plus': 'k2plus',
}
export const QUALITY_LABEL: Record<Quality, string> = {
  audio: 'Audio', sd: 'SD', hd: 'HD', fullHd: 'Full HD', k2: '2K', k2plus: '2K+',
}

export const TIERS = ['Free', 'Pay-As-You-Go', 'Pay-As-You-Go-On-Demand', 'Enterprise'] as const
export type Tier = typeof TIERS[number]

export type QualityCounts = Record<Quality, number>

export type Row = {
  userId: string
  email: string
  tier: Tier
  year: number
  month: number
  ym: string
  pub: QualityCounts
  view: QualityCounts
  pubTotal: number
  viewTotal: number
  total: number
}

export type Measure = 'publisher' | 'viewer' | 'total'

export type Filters = {
  tiers: Set<Tier>
  qualities: Set<Quality>
  monthRange: [string, string] | null
  search: string
  users: Set<string>
  excludedUsers: Set<string>
}

export type Dim = 'tier' | 'month' | 'quality' | 'user'
