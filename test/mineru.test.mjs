import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveMineruToken, importFiles, enqueue, parseJob, extractObservationCandidates } from '../dsh/mineru.js'

test('mineru: Token 优先级、文件入队与 MLD 8 项指标本机抽取', () => {
  const fromFile = resolveMineruToken({ readFileFn: () => 'file-secret-1234', env: { MINERU_TOKEN: 'env-5678' } })
  assert.equal(fromFile.source, 'file')
  assert.equal(fromFile.token, 'file-secret-1234')

  const fromEnv = resolveMineruToken({ readFileFn: () => null, env: { MINERU_TOKEN: 'env-5678' } })
  assert.equal(fromEnv.source, 'env')

  const batch = importFiles([{ name: 'report.pdf', size: 1024 }, { name: 'notes.txt', size: 120 }, { name: 'bad.exe', size: 10 }])
  assert.equal(batch.accepted.length, 2)
  assert.equal(batch.rejected.length, 1)
  const q = enqueue(batch)
  assert.equal(parseJob(q.jobs[0], { token: null }).status, 'needsSetup')

  const text = '2026-11-20\nARSA酶活性: 118.5 nmol/h/mg\n尿硫苷脂比值: 1.42 μmol/mmol\n正中神经MCV: 42.5 m/s\n胆囊息肉: 6.2 mm'
  const cands = extractObservationCandidates(text)
  const codes = cands.map((c) => c.payload.metricCode)
  assert.ok(codes.includes('ARSA_ENZYME_ACTIVITY'))
  assert.ok(codes.includes('URINE_SULFATIDE_RATIO'))
  assert.ok(codes.includes('MEDIAN_MCV_MS'))
  assert.ok(codes.includes('GB_WALL_POLYP_MM'))
})
