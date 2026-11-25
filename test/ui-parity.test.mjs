import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

test('ui-parity: public/ 与 prototypes/v0.1 定点移植完全一致', () => {
  const out = execFileSync(process.execPath, ['scripts/check-ui-parity.mjs'], { cwd: ROOT, encoding: 'utf8' })
  assert.match(out, /ui-parity/)
})
