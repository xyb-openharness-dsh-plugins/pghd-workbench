import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, createSubject, deleteSubject, addRecord, saveHospital, readBootstrap } from '../lib/db.mjs'

test('db-crud: 新建真实档案、追加 MLD 专科记录与删除保护', () => {
  const db = openStore(':memory:')
  try {
    seedDemoData(db)
    const created = createSubject(db, { name: '小安（个人测试）', ageYears: 5, meta: 'ARSA 随访' })
    assert.ok(created.profileKey.startsWith('local-'))

    const r1 = addRecord(db, { kind: 'lab', profileKey: created.profileKey, payload: { metricKey: 'ARSA_ENZYME_ACTIVITY', date: '2026-11-20', value: 98.5, unit: 'nmol/h/mg' } })
    assert.equal(r1.ok, true)
    const r2 = addRecord(db, { kind: 'treatment', profileKey: created.profileKey, payload: { courseKind: 'hsc_gene_therapy', title: '自体 HSC 基因治疗', startDate: '2026-11-01' } })
    assert.equal(r2.ok, true)
    const r3 = addRecord(db, { kind: 'nerve_gallbladder', profileKey: created.profileKey, payload: { assessedOn: '2026-11-21', medianMcvMs: 41.2, gbWallPolypMm: 2.3 } })
    assert.equal(r3.ok, true)
    const h1 = saveHospital(db, { profileKey: created.profileKey, name: '测试儿童医院', dept: '神经内科' })
    assert.equal(h1.ok, true)

    const boot = readBootstrap(db)
    const p = boot.profiles.find((x) => x.id === created.profileKey)
    assert.equal(p.labs.length, 1)
    assert.equal(p.treatments.length, 1)
    assert.equal(p.nerveGallbladderLogs.length, 1)
    assert.equal(p.hospitals.length, 1)

    // 演示档案不可删除
    const noDel = deleteSubject(db, 'chenchen')
    assert.equal(noDel.deleted, null)
    // 自建档案可删除
    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.deleted, created.profileKey)
  } finally {
    closeStore(db)
  }
})
