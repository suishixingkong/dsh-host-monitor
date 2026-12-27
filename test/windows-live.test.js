import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import { WindowsCollector } from '../lib/windows.js'
import { internals } from '../index.js'

const { HostMonitor } = internals
const isWindows = process.platform === 'win32'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

test('Windows live: collector returns real inventory and changing samples', { skip: !isWindows, timeout: 60000 }, async () => {
  const collector = new WindowsCollector(
    { intervalMs: 500, inventoryIntervalMs: 60000 },
    { timeoutMs: 30000 },
  )
  try {
    const first = await collector.nextRaw(Date.now())
    const second = await collector.nextRaw(Date.now())
    assert.equal(first.platform, 'win32')
    assert.equal(first.hardware.available, true)
    assert.equal(first.hardware.os.caption.includes('Windows'), true)
    assert.equal(
      first.hardware.errors.some((item) => /invalid class|invalid namespace|无效类|无效命名空间/i.test(item)),
      false,
      `unexpected WMI errors: ${first.hardware.errors.join(' | ')}`,
    )
    assert.equal(first.hardware.cpu.name.length > 0, true)
    assert.equal(first.hardware.cpu.physicalCores > 0, true)
    assert.equal(first.hardware.cpu.sockets > 0, true)
    assert.equal(first.cpu.cores.length, os.cpus().length)
    assert.equal(first.hardware.cpu.logicalProcessors, os.cpus().length)
    assert.equal(first.meminfo.MemTotal > 0, true)
    assert.equal(first.hardware.memory.totalBytes > 0, true)
    assert.equal(first.hardware.memory.modules.length > 0, true)
    assert.equal(first.hardware.memory.modules.every((module) => module.capacityBytes > 0), true)
    assert.equal(first.hardware.disks.length > 0, true)
    assert.equal(first.disks.length, first.hardware.disks.length)
    assert.equal(first.mounts.length > 0, true)
    assert.equal(first.mounts.some((m) => Number.isFinite(m.usagePct)), true)
    assert.equal(first.diskIo.size > 0, true)
    assert.equal(first.netdev.size > 0, true)
    assert.equal(first.hardware.networkAdapters.length > 0, true)
    assert.equal(first.netNames.length > 0, true)
    assert.equal(Array.isArray(first.hardware.gpus), true)
    assert.equal(Array.isArray(first.hardware.videoControllers), true)
    assert.equal(first.hardware.videoControllers.length > 0, true)
    assert.equal(first.hardware.motherboard.manufacturer != null, true)
    assert.equal(first.hardware.bios.manufacturer != null, true)
    assert.equal(first.hardware.bios.smbiosVersion != null, true)
    assert.equal(first.hardware.system.chassisTypes.length > 0, true)
    assert.equal(first.hardware.networkAdapters.some((adapter) => adapter.virtual === false), true)
    assert.equal(first.hardware.disks.some((disk) => disk.mounts.length > 0), true)
    if (first.gpus.length > 0) {
      const gpuInfo = first.gpus[0]
      assert.equal(['intel', 'amd', 'nvidia', 'qualcomm', 'microsoft', 'unknown'].includes(gpuInfo.vendor), true)
      assert.equal(['windows-perf', 'windows-video-controller'].includes(gpuInfo.source), true)
      assert.equal(gpuInfo.name.length > 0, true)
    }
    assert.equal(second.platform, 'win32')
    assert.equal(second.time > first.time, true)
    assert.equal(second.hardware.collectedAt, first.hardware.collectedAt)
  } finally {
    collector.stop()
  }
})

test('Windows live: HostMonitor reaches ready snapshots with hardware telemetry', { skip: !isWindows, timeout: 60000 }, async () => {
  const monitor = new HostMonitor(
    { intervalMs: 500, historyPoints: 40, gpuEnabled: true },
    { platform: 'win32' },
  )
  try {
    monitor.start()
    const deadline = Date.now() + 30000
    let snap
    while (Date.now() < deadline) {
      snap = monitor.getSnapshot().data
      if (snap.ready && snap.cpu && snap.cpu.usagePct != null) break
      await sleep(150)
    }
    assert.equal(snap.ready, true, snap.error || 'monitor did not become ready')
    assert.equal(snap.platform, 'win32')
    assert.match(snap.host.osName, /Windows/)
    assert.equal(snap.cpu.usagePct >= 0 && snap.cpu.usagePct <= 100, true)
    assert.equal(snap.cpu.cores.length, os.cpus().length)
    assert.equal(snap.cpu.freqMHz > 0, true)
    assert.equal(snap.memory.totalBytes > 0, true)
    assert.equal(snap.memory.usagePct >= 0 && snap.memory.usagePct <= 100, true)
    assert.equal(snap.memory.swapSupported, false)
    assert.equal(snap.memory.commit.limitBytes > 0, true)
    assert.equal(snap.memory.commit.usagePct >= 0, true)
    assert.equal(snap.disks.length > 0, true)
    for (const disk of snap.disks) {
      assert.equal(disk.mounts.length > 0, true)
      assert.equal(disk.temperature.source === 'windows-storage' || disk.temperature.source === null, true)
      assert.equal(disk.io != null, true)
    }
    assert.equal(snap.network.interfaces.length > 0, true)
    for (const iface of snap.network.interfaces) {
      assert.equal(['up', 'down', 'unknown'].includes(iface.state), true)
      assert.equal(iface.rxBps != null && iface.txBps != null, true)
    }
    assert.equal(snap.hardware.available, true)
    assert.equal(snap.hardware.memory.moduleCount > 0, true)
    assert.equal(snap.hardware.cpu.physicalCores > 0, true)
    assert.equal(snap.hardware.cpu.sockets > 0, true)
    assert.equal(snap.hardware.motherboard.manufacturer.length > 0, true)
    assert.equal(snap.hardware.disks.length > 0, true)
    assert.equal(snap.hardware.networkAdapters.length > 0, true)
    assert.equal(snap.hardware.bios.smbiosVersion.length > 0, true)
    if (snap.gpus.length > 0) {
      assert.equal(snap.gpu.available, true)
      assert.equal(snap.gpu.vendor != null, true)
      assert.equal(Number.isFinite(snap.gpu.memory.usagePct), true)
      assert.equal(snap.gpus.some((g) => ['windows-perf', 'nvidia-smi'].includes(g.source)), true)
      const generic = snap.gpus.find((g) => g.source === 'windows-perf')
      if (generic) {
        assert.equal(generic.memory.integrated != null, true)
        assert.equal(generic.memory.totalBytes > 0, true)
        assert.equal(generic.usageStatus === 'unknown' || generic.usageStatus === 'ok', true)
      }
    }
    assert.equal(monitor.history.length >= 1, true)
    assert.equal(typeof snap.overallStatus, 'string')
    assert.equal(Array.isArray(snap.overallReasons), true)
  } finally {
    monitor.stop()
  }
})
