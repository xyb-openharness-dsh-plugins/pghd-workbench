import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, bootstrapForExit, readDerivedStatus } from '../lib/db.mjs'

test('readmodels & privacy: 三出口强制过滤 is_private=1', () => {
  const db = openStore(':memory:')
  try {
    const res = seedDemoData(db)
    assert.equal(res.profiles, 2)
    const full = bootstrapForExit(db, 'full')
    assert.ok(full.profiles[0].feelings.length >= 1)
    for (const exit of ['dashboard', 'export', 'ai']) {
      const stripped = bootstrapForExit(db, exit)
      assert.equal(stripped.profiles[0].feelings.length, 0, `${exit} 出口必须过滤私密感受`)
      assert.ok(stripped.profiles[0].privateCount >= 1)
    }
    const status = readDerivedStatus(db, 'chenchen', '2026-11-25')
    assert.equal(status.latestLoes, 6)
    assert.equal(status.latestGmfc, 1)
    assert.ok(status.latestArsa > 100)
  } finally {
    closeStore(db)
  }
})
