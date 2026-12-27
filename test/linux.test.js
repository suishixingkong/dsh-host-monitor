import test from 'node:test'
import assert from 'node:assert/strict'

import { internals } from '../index.js'

const { HostMonitor, normalizeConfig } = internals
const GIB = 1024 ** 3

function cpu(agg, cores) {
  return {
    agg: {
      user: 100,
      nice: 0,
      system: 50,
      idle: 850,
      iowait: 0,
      irq: 0,
      softirq: 0,
      steal: 0,
      total: 1000,
      ...agg,
    },
    cores: [
      {
        id: 0,
        user: 100,
        nice: 0,
        system: 50,
        idle: 850,
        iowait: 0,
        irq: 0,
        softirq: 0,
        steal: 0,
        total: 1000,
        ...cores,
      },
    ],
  }
}

function linuxRaw(overrides = {}) {
  return {
    time: 1700000000000,
    cpu: cpu(),
    freqMHz: 3600,
    load: { load1: 0.5, load5: 0.4, load15: 0.3, running: 1, processes: 120 },
    meminfo: {
      MemTotal: 16 * GIB,
      MemAvailable: 8 * GIB,
      MemFree: 2 * GIB,
      Buffers: 512 * 1024 ** 2,
      Cached: 2 * GIB,
      SReclaimable: 0,
      Shmem: 0,
      SwapTotal: 4 * GIB,
      SwapFree: 3 * GIB,
    },
    vmstat: { pswpin: 10, pswpout: 20 },
    psi: { cpu: { some: { avg10: 1 } }, memory: null, io: null },
    hwmonTemps: [
      { chip: 'coretemp', label: 'Package id 0', valueC: 50, devicePath: '/devices/cpu' },
      { chip: 'nvme', label: 'Composite', valueC: 40, devicePath: '/dev/disk1' },
    ],
    disks: [
      {
        name: 'sda',
        model: 'Test SSD',
        type: 'ssd',
        rotational: false,
        sizeBytes: 100 * GIB,
        devicePath: '/dev/disk0',
      },
      {
        name: 'nvme0n1',
        model: 'Test NVMe',
        type: 'nvme',
        rotational: false,
        sizeBytes: 200 * GIB,
        devicePath: '/dev/disk1',
      },
    ],
    mounts: [
      {
        parent: 'sda',
        device: '/dev/sda1',
        mountPoint: '/',
        fsType: 'ext4',
        totalBytes: 100 * GIB,
        usedBytes: 40 * GIB,
        availBytes: 60 * GIB,
        usagePct: 40,
      },
    ],
    diskstats: new Map([
      [
        'sda',
        {
          reads: 100,
          readSectors: 2000,
          readMs: 500,
          writes: 50,
          writeSectors: 1000,
          writeMs: 300,
          inflight: 0,
          ioMs: 800,
        },
      ],
    ]),
    netdev: new Map([
      [
        'eth0',
        {
          rxBytes: 1000,
          rxPackets: 10,
          rxErrors: 0,
          rxDrops: 0,
          txBytes: 2000,
          txPackets: 20,
          txErrors: 0,
          txDrops: 0,
        },
      ],
    ]),
    netNames: ['eth0'],
    netDetails: new Map([
      [
        'eth0',
        {
          state: 'up',
          carrier: 1,
          speedMbps: 1000,
          mtu: 1500,
          mac: '00:11:22:33:44:55',
        },
      ],
    ]),
    netAddrs: new Map([['eth0', [{ family: 'IPv4', address: '192.168.1.2' }]]]),
    uptimeSec: 3600,
    ...overrides,
  }
}

test('Linux config normalization remains compatible and accepts Windows mount paths', () => {
  const cfg = normalizeConfig({
    intervalMs: 2000,
    mounts: ['/', '/home', 'C:\\', 'd:/data', 'relative'],
    interfaces: ['eth0'],
    inventoryIntervalMs: 100,
    windowsPowerShellCommand: '  powershell.exe  ',
  })
  assert.deepEqual(cfg.mounts, ['/', '/home', 'C:\\', 'd:/data'])
  assert.deepEqual(cfg.interfaces, ['eth0'])
  assert.equal(cfg.inventoryIntervalMs, 5000)
  assert.equal(cfg.windowsPowerShellCommand, 'powershell.exe')
  assert.deepEqual(cfg.thresholds.commitUsage, [80, 95])
  assert.deepEqual(cfg.thresholds.cpuUsage, [80, 92])
  assert.equal(normalizeConfig({}).mounts, 'auto')
})

test('Linux snapshot path keeps /proc-style CPU, memory, disk, network and hwmon behavior', () => {
  const prev = linuxRaw()
  const cur = linuxRaw({
    time: prev.time + 2000,
    cpu: cpu({ user: 150, system: 70, idle: 980, total: 1200 }, { user: 150, system: 70, idle: 980, total: 1200 }),
    vmstat: { pswpin: 20, pswpout: 30 },
    diskstats: new Map([
      [
        'sda',
        {
          reads: 110,
          readSectors: 3000,
          readMs: 600,
          writes: 55,
          writeSectors: 1500,
          writeMs: 350,
          inflight: 1,
          ioMs: 1000,
        },
      ],
    ]),
    netdev: new Map([
      [
        'eth0',
        {
          rxBytes: 3000,
          rxPackets: 30,
          rxErrors: 0,
          rxDrops: 0,
          txBytes: 6000,
          txPackets: 60,
          txErrors: 0,
          txDrops: 0,
        },
      ],
    ]),
    uptimeSec: 3602,
  })
  const host = new HostMonitor({ intervalMs: 2000, historyPoints: 30, gpuEnabled: false }, { platform: 'linux' })
  host.hostInfo = {
    hostname: 'linux-host',
    osName: 'Test Linux',
    kernel: '6.8.0-test',
    platform: 'linux',
    arch: 'x64',
    cpuModel: 'Test CPU',
    cores: 1,
  }
  const snap = host.buildSnapshot(cur, prev, 2000, cur.time)
  assert.equal(snap.ready, true)
  assert.equal(snap.platform, 'linux')
  assert.equal(snap.cpu.usagePct, 35)
  assert.equal(snap.cpu.physicalCores, null)
  assert.equal(snap.cpu.userPct, 25)
  assert.equal(snap.cpu.systemPct, 10)
  assert.equal(snap.cpu.cores[0].usagePct, 35)
  assert.equal(snap.cpu.temperatureC, 50)
  assert.equal(snap.cpu.sensors[0].chip, 'coretemp')
  assert.equal(snap.cpu.load.load1, 0.5)
  assert.equal(snap.cpu.freqMHz, 3600)

  assert.equal(snap.memory.totalBytes, 16 * GIB)
  assert.equal(snap.memory.usagePct, 50)
  assert.equal(snap.memory.cachedBytes, 2 * GIB)
  assert.equal(snap.memory.buffersBytes, 512 * 1024 ** 2)
  assert.equal(snap.memory.swapTotalBytes, 4 * GIB)
  assert.equal(snap.memory.swapUsagePct, 25)
  assert.equal(snap.memory.swapSupported, true)
  assert.equal(snap.memory.commit, null)
  assert.equal(snap.memory.swapInBps, 20480)
  assert.equal(snap.memory.swapOutBps, 20480)
  assert.equal(snap.memory.status, 'ok')
  assert.equal(snap.memory.reasons.length, 0)

  const sda = snap.disks.find((d) => d.name === 'sda')
  const nvme = snap.disks.find((d) => d.name === 'nvme0n1')
  assert.equal(sda.io.readBps, 256000)
  assert.equal(sda.io.writeBps, 128000)
  assert.equal(sda.io.readIops, 5)
  assert.equal(sda.io.writeIops, 2.5)
  assert.equal(sda.io.awaitMs, 10)
  assert.equal(sda.io.utilPct, 10)
  assert.equal(sda.usagePct, 40)
  assert.equal(sda.temperature.source, 'smartctl')
  assert.equal(sda.temperature.valueC, null)
  assert.equal(sda.mounts[0].mountPoint, '/')
  assert.equal(nvme.temperature.source, 'hwmon')
  assert.equal(nvme.temperature.valueC, 40)
  assert.equal(nvme.io, null)

  assert.equal(snap.network.interfaces.length, 1)
  const iface = snap.network.interfaces[0]
  assert.equal(iface.name, 'eth0')
  assert.equal(iface.rxBps, 1000)
  assert.equal(iface.txBps, 2000)
  assert.equal(iface.rxPps, 10)
  assert.equal(iface.txPps, 20)
  assert.equal(iface.utilPct, 0)
  assert.equal(iface.status, 'ok')
  assert.equal(snap.gpu.enabled, false)
  assert.equal(snap.hardware, null)
  assert.equal(snap.gpus.length, 0)
  assert.equal(snap.overallStatus, 'ok')
  assert.equal(snap.incomplete, true)
  assert.equal(snap.historyWindowSec, 58)
  assert.equal(host.getHistory(60).data.points.length, 0)
  assert.equal(host.history.length, 1)
  assert.equal(host.history[0].cpu, 35)
  assert.equal(host.history[0].netRx, 1000)
  assert.equal(host.history[0].diskWrite, 128000)
})
