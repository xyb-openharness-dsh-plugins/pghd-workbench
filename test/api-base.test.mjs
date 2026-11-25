import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeApiBase, validateApiBase, buildApiUrl, guardStartupApiBase, detectForm } from '../lib/api-base.js'

test('api-base: standalone 与 hosted 归一化及防 /api/api', () => {
  assert.equal(normalizeApiBase(''), '')
  assert.equal(normalizeApiBase('/'), '')
  assert.equal(normalizeApiBase('/api/pghd/'), '/api/pghd')
  assert.equal(validateApiBase('/api/pghd').ok, true)
  assert.equal(validateApiBase('/api').ok, false)
  assert.equal(validateApiBase('https://evil.example/api/pghd').ok, false)
  assert.equal(buildApiUrl('/api/pghd', '/api/bootstrap'), '/api/pghd/api/bootstrap')
  assert.equal(detectForm(''), 'standalone')
  assert.equal(detectForm('/api/pghd'), 'hosted')
  assert.equal(guardStartupApiBase('/api').ok, false)
})
