import { describe, it, expect } from 'vitest'
import { cn } from '@/lib/utils'

describe('cn utility', () => {
  it('should merge tailwind classes correctly', () => {
    const result = cn('px-2 py-2', 'px-4')
    // px-4 should override px-2
    expect(result).toBe('py-2 px-4')
  })

  it('should handle conditional classes', () => {
    const result = cn('base', true && 'is-true', false && 'is-false')
    expect(result).toContain('base')
    expect(result).toContain('is-true')
    expect(result).not.toContain('is-false')
  })

  it('should handle undefined or null inputs', () => {
    const result = cn('base', undefined, null, '')
    expect(result).toBe('base')
  })
})
