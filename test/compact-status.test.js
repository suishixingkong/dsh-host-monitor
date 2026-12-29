import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const monitor = readFileSync(new URL('../client.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n')

test('多卡状态固定间隔、不重复标签，并用双值兼容单卡', () => {
  const start = monitor.indexOf('    function sidebarGpuValues(')
  const end = monitor.indexOf('    function CompactBar', start)
  assert.ok(start > 0 && end > start)
  assert.ok(monitor.slice(start, end).includes(".join(' / ')"), '比值之间用带空格的斜杠分隔')
  const compact = monitor.slice(start, monitor.indexOf('    function PanelIcon', end))
  assert.match(compact, /const multiple = gpus\.length > 1/)
  const sidebar = monitor.slice(monitor.indexOf('    function SidebarStatus('), monitor.indexOf('    function PanelIcon'))
  assert.match(sidebar, /gpuLive\.hasUsage/)
  assert.match(sidebar, /gpuLive\.hasMemory/)
  assert.match(monitor, /\.hm-bar-v \{[^}]*font-weight: inherit/)
  assert.match(monitor, /separate\.usage\.slice\('GPU '\.length\)/)
  assert.match(monitor, /separate\.memory\.slice\(t\('bar\.vram'\)\.length \+ 1\)/)
})

test('刷新可取消旧请求，等待恢复不留下未处理的网络错误', () => {
  const start = monitor.indexOf('    async function requestStore()')
  const end = monitor.indexOf('    function useHostStore()', start)
  const pool = monitor.slice(start, end)
  assert.match(pool, /store\.controller = controller/)
  assert.match(pool, /if \(requestId !== store\.requestId\) return/)
  assert.match(pool, /requestId === store\.requestId/)
  assert.match(pool, /function refreshStore\(\) \{\s*if \(!store\.active\) return\s*store\.paused = false/)
})
