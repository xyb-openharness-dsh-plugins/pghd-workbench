import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { Workbench } from '../dsh/workbench.js'
import { createHandler } from '../dsh/server.js'
import { PLUGIN_ID, API_PREFIX, UI_ENTRY } from '../lib/identity.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

test('dsh/index.js 静态契约：导出 name/inject/apply/Config 且含 UI 前缀挂载', () => {
  const src = readFileSync(join(ROOT, 'dsh/index.js'), 'utf8')
  assert.match(src, /export const name = PLUGIN_ID/)
  assert.match(src, /export const inject = \['webServer', 'connection'\]/)
  assert.match(src, /export function apply\(ctx/)
  assert.match(src, /export const Config = Schema\.object/)
  assert.match(src, /config\?\.root/)
  assert.match(src, /path:\s*'\/'\s*\+\s*API_PREFIX/)
})

test('identity 常量与 cordis.patch.yml 保持一致（pghd-main / pghd）', () => {
  assert.equal(PLUGIN_ID, 'pghd-main')
  assert.equal(API_PREFIX, 'pghd')
  assert.equal(UI_ENTRY, 'index.html')
  const patch = readFileSync(join(ROOT, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /id:\s*pghd-main/)
  assert.match(patch, /dshHomePath\('pghd'\)/)
})

test('托管前缀 /api/pghd 下 API 与 UI 路由正常响应', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'pghd-host-'))
  const wb = new Workbench({ root: dir })
  wb.open()
  const handler = createHandler({
    apiBase: `/api/${API_PREFIX}`,
    publicDir: join(ROOT, 'public'),
    services: {
      version: '0.1.0',
      displayVersion: 'v0.1.0',
      buildDate: '2026-11-28',
      capabilities: ['health', 'bootstrap'],
      bootstrap: () => wb.bootstrap(),
    },
  })

  const invoke = (url) => new Promise((resolve) => {
    let status = 0
    let body = ''
    const req = { method: 'GET', url, on: () => {} }
    const res = {
      writeHead: (s) => { status = s },
      end: (b = '') => { body = String(b); resolve({ status, body }) },
    }
    handler(req, res)
  })

  try {
    const health = await invoke(`/api/${API_PREFIX}/api/health`)
    assert.equal(health.status, 200)
    assert.equal(JSON.parse(health.body).ok, true)

    const ui = await invoke(`/${API_PREFIX}/`)
    assert.equal(ui.status, 200)
    assert.match(ui.body, /小苗宝 PghdPal/)
  } finally {
    wb.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
