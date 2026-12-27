import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'

const clientPath = new URL('../client.js', import.meta.url)
const source = readFileSync(clientPath, 'utf8')

function dictionaryBlock(lang) {
  const startMarker = `      ${lang}: {`
  const start = source.indexOf(startMarker)
  assert.notEqual(start, -1, `missing ${lang} dictionary`)
  const laterMarkers = ['ru', 'zh', 'en']
    .map((id) => ({ id, index: source.indexOf(`      ${id}: {`) }))
    .filter((entry) => entry.index > start)
    .map((entry) => entry.index)
  const end = laterMarkers.length
    ? Math.min(...laterMarkers)
    : source.indexOf('    }\n\n    function detectLang', start + startMarker.length)
  assert.notEqual(end, -1, `missing end of ${lang} dictionary`)
  return source
    .slice(start + startMarker.length, end)
    .trim()
    .replace(/,\s*$/, '')
    .replace(/}\s*$/, '')
    .replace(/,\s*$/, '')
}

function parseDictionary(lang) {
  return vm.runInNewContext(`({${dictionaryBlock(lang)}})`)
}

test('client script parses and dictionaries have identical keys', () => {
  assert.doesNotThrow(() => new vm.Script(source, { filename: 'client.js' }))
  const ru = parseDictionary('ru')
  const zh = parseDictionary('zh')
  const en = parseDictionary('en')
  assert.deepEqual(Object.keys(ru).sort(), Object.keys(en).sort())
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
  assert.equal(Object.keys(en).length > 260, true)
})

test('all literal translation keys used by the client exist in all three dictionaries', () => {
  const ru = parseDictionary('ru')
  const zh = parseDictionary('zh')
  const en = parseDictionary('en')
  const keys = new Set()
  const re = /\bt\(\s*'([A-Za-z0-9_.-]+)'/g
  let match
  while ((match = re.exec(source))) keys.add(match[1])
  const literalKeys = [...keys].filter((key) => !key.endsWith('.'))
  const missingEn = literalKeys.filter((key) => !(key in en))
  const missingRu = literalKeys.filter((key) => !(key in ru))
  const missingZh = literalKeys.filter((key) => !(key in zh))
  assert.deepEqual(missingEn, [])
  assert.deepEqual(missingRu, [])
  assert.deepEqual(missingZh, [])
})

test('Windows and hardware inventory translations are present and non-empty', () => {
  const ru = parseDictionary('ru')
  const zh = parseDictionary('zh')
  const en = parseDictionary('en')
  const required = [
    'hardware.title',
    'hardware.system',
    'hardware.processor',
    'hardware.board',
    'hardware.motherboard',
    'hardware.bios',
    'hardware.memoryModules',
    'hardware.graphics',
    'hardware.storage',
    'hardware.network',
    'mem.commit',
    'mem.commitHint',
    'gpu.memorySharedHint',
    'gpu.memoryPool',
    'hist.gpuPool',
    'reason.metric.gpu.memoryPool',
    'gpu.source.windows-perf',
    'disks.source.windows-storage',
    'cpu.loadUnavailable',
    'cpu.physicalCores',
    'cpu.logicalHint',
    'host.coresDetailed',
    'bar.stale',
    'readonlyNoteWindows',
  ]
  for (const key of required) {
    assert.equal(typeof en[key], 'string', `en.${key}`)
    assert.equal(en[key].length > 0, true, `en.${key} is empty`)
    assert.equal(typeof ru[key], 'string', `ru.${key}`)
    assert.equal(ru[key].length > 0, true, `ru.${key} is empty`)
    assert.equal(typeof zh[key], 'string', `zh.${key}`)
    assert.equal(zh[key].length > 0, true, `zh.${key} is empty`)
  }
})

test('language detection supports ru, zh and en with en fallback', () => {
  assert.match(source, /raw\.indexOf\('zh'\) === 0\) return 'zh'/)
  assert.match(source, /raw\.indexOf\('ru'\) === 0\) return 'ru'/)
  assert.match(source, /return 'en'\s*}\s*function translate/)
  const zh = parseDictionary('zh')
  const en = parseDictionary('en')
  const ru = parseDictionary('ru')
  assert.equal(zh['menu.title'], '主机监控')
  assert.equal(zh['menu.title'], zh['page.title'])
  assert.equal(en['menu.title'], 'DSH-host monitor')
  assert.equal(ru['menu.title'], 'DSH-host monitor')
  assert.equal(zh['page.title'], '主机监控')
  assert.equal(zh['hardware.title'], '硬件信息')
  assert.equal(zh['mem.commit'], '提交内存')
})

test('MITNC-1.0 license text, copyright holder, notice and package metadata are present', () => {
  const license = readFileSync(new URL('../LICENSE', import.meta.url), 'utf8')
  const notice = readFileSync(new URL('../NOTICE', import.meta.url), 'utf8')
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.match(license, /^MIT \+ NO CLAUDE License \(MITNC-1\.0\)/)
  assert.match(license, /^SPDX-License-Identifier: LicenseRef-MITNC-1\.0$/m)
  assert.match(license, /^Copyright \(c\) 2026 suishixingkong$/m)
  assert.match(license, /2\. NO CLAUDE EXCLUSION AND RESERVATION OF RIGHTS\./)
  assert.equal(license.includes('The Shop'), false)
  assert.match(notice, /Copyright \(c\) 2026 rusrisotto/)
  assert.match(notice, /MIT License/)
  assert.equal(pkg.license, 'SEE LICENSE IN LICENSE')
  assert.equal(pkg.files.includes('NOTICE'), true)
  assert.equal(pkg.files.includes('lib'), true)
})
