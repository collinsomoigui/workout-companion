import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import { EXERCISES } from '../../src/data/exercises'
import { MUSCLES } from '../../src/data/schema'
import { BODY_SIDES, bodyFile, partOf } from '../../src/ui/Body'
import { hasPicture, pictureUrl } from '../../src/ui/Illustration'

test('every built-in exercise has its pictures', () => {
  for (const { id } of EXERCISES) {
    expect(hasPicture(id), id).toBe(true)
    for (const n of [0, 1] as const) expect(existsSync(`public/${pictureUrl(id, n).replace(/^\//, '')}`), `${id}-${n}`).toBe(true)
  }
})

test('every muscle can be lit on the body', () => {
  for (const m of MUSCLES) expect([...BODY_SIDES.front, ...BODY_SIDES.back], m).toContain(m)
  for (const side of ['front', 'back'] as const) for (const layer of ['base', ...BODY_SIDES[side]]) expect(existsSync(`public/${bodyFile(layer, side)}`), `${layer} ${side}`).toBe(true)
})

test('the body shows the half that is trained', () => {
  expect(partOf(['Chest', 'Back', 'Core'])).toBe('upper')
  expect(partOf(['Thighs', 'Calves', 'Core'])).toBe('lower')
  expect(partOf(['Chest', 'Thighs'])).toBe('full')
})
