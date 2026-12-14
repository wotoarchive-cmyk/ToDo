import { expect, it } from 'vitest'

it('il fuso richiesto con TEST_TZ è effettivamente applicato', () => {
  const wanted = process.env.TEST_TZ
  if (!wanted) return
  expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(wanted)
})
