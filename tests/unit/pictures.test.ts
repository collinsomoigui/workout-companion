import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import { EXERCISES } from '../../src/data/exercises'
import { hasPicture } from '../../src/ui/Illustration'

test('every built-in exercise has its pictures', () => {
  for (const { id } of EXERCISES) {
    expect(hasPicture(id), id).toBe(true)
    for (const n of id === 'plank' ? [0] : [0, 1]) expect(existsSync(`public/exercises/${id}-${n}.webp`), `${id}-${n}`).toBe(true)
  }
})
