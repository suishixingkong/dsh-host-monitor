import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'

import {
  normalizeLuid,
  parseLinkSpeedMbps,
  normalizeMountPoint,
  normalizeMac,
  memoryTypeLabel,
  formFactorLabel,
  cpuArchitectureLabel,
  chassisTypeLabel,
  gpuVendorInfo,
  parseCollectorMessage,
  parseGpuAdapterMemory,
  parseGpuEngineSummary,
  selectDxgiAdapters,
  buildGenericGpus,
  normalizeWindowsInventory,
  readWindowsCpuStats,
  readWindowsCpuFreqMHz,
  selectWindowsMounts,
  selectWindowsNetNames,
  computeWindowsDiskIo,
  buildWindowsRaw,
} from '../lib/windows.js'
import { internals } from '../index.js'
import { buildSmbiosFixture } from '../test-support/smbios-fixture.js'

const { HostMonitor, normalizeConfig, parseNvidiaSmi } = internals
const MIB = 1024 ** 2
const GIB = 1024 ** 3
const LUID_INTEL = '0x00000000_0x0000d410'
const LUID_BASIC = '0x00000000_0x0000d853'

function dxgiFixture(overrides = {}) {
  return {
    name: 'Intel(R) UHD Graphics 730',
    vendorId: 0x8086,
    deviceId: 0x4692,
    dedicatedVideoMemoryBytes: 128 * MIB,
    dedicatedSystemMemoryBytes: 0,
    sharedSystemMemoryBytes: 1024 * MIB,
    luid: '0x00000000_0x0000D410',
    flags: 0,
    ...overrides,
  }
}

function rawInventoryFixture() {
  return {
    collectedAt: 1700000000000,
    os: {
      caption: 'Microsoft Windows 11 Pro',
      version: '10.0.26300',
      build: '26300',
      architecture: '64-bit',
      totalVisibleMemoryBytes: 16 * GIB,
      freePhysicalMemoryBytes: 4 * GIB,
      totalVirtualMemoryBytes: 24 * GIB,
      freeVirtualMemoryBytes: 8 * GIB,
    },
    computer: {
      manufacturer: 'Test OEM',
      model: 'Test Station',
      systemFamily: 'Test Family',
      totalPhysicalMemoryBytes: 16 * GIB,
      processors: 1,
    },
    enclosure: { serialNumber: 'SYS-SERIAL', chassisTypes: [3] },
    cpu: {
      name: 'Test Core i5',
      manufacturer: 'GenuineIntel',
      sockets: 1,
      physicalCores: 6,
      logicalProcessors: 12,
      maxClockMHz: 2500,
      l2CacheKB: 7680,
      l3CacheKB: 18432,
      architectureCode: 9,
      virtualizationFirmwareEnabled: true,
      processors: [],
    },
    baseBoard: {
      manufacturer: 'Test OEM',
      product: 'BOARD-1',
      version: 'A00',
      serialNumber: 'BOARD-SERIAL',
    },
    bios: {
      manufacturer: 'Test OEM',
      smbiosVersion: '1.2.3',
      version: 'BIOS-1',
      releaseDate: '2025-01-02T00:00:00.000Z',
    },
    memoryModules: [
      {
        bank: null,
        locator: 'DIMM1',
        manufacturer: 'TestMem',
        partNumber: 'PART-1',
        serial: 'S1',
        capacityBytes: 16 * GIB,
        speedMHz: 3200,
        configuredClockSpeedMHz: 2400,
        smbiosMemoryTypeCode: 26,
        formFactorCode: 8,
      },
    ],
    videoControllers: [
      {
        name: 'Virtual Display',
        vendor: 'Test',
        driverVersion: '1.0',
        pnpDeviceId: 'ROOT\\DISPLAY\\0000',
        physical: false,
        virtual: true,
      },
      {
        name: 'Intel(R) UHD Graphics 730',
        vendor: 'Intel Corporation',
        driverVersion: '32.0.101.7088',
        driverDate: '2026-06-17T00:00:00.000Z',
        adapterRamBytes: 2147479552,
        pnpDeviceId: 'PCI\\VEN_8086&DEV_4692',
        physical: true,
        virtual: false,
      },
    ],
    dxgiAdapters: [
      dxgiFixture(),
      dxgiFixture({ luid: '0x00000001_0x52965453' }),
      dxgiFixture({ luid: '0x00000000_0x000030EE5' }),
      {
        name: 'Microsoft Basic Render Driver',
        vendorId: 0x1414,
        deviceId: 0x008c,
        dedicatedVideoMemoryBytes: 0,
        sharedSystemMemoryBytes: 1024 * MIB,
        luid: '0x00000000_0x0000D853',
        flags: 2,
      },
    ],
    disks: [
      {
        index: 0,
        name: 'disk0',
        model: 'Test NVMe',
        serial: 'DISK-SERIAL',
        firmware: 'FW1',
        busType: 'NVMe',
        type: 'nvme',
        rotational: false,
        mediaType: 'SSD',
        sizeBytes: 256 * GIB,
        health: 'passed',
        healthStatus: 'Healthy',
        temperatureC: 41,
        mounts: [
          {
            device: 'C:',
            mountPoint: os.tmpdir(),
            fsType: 'NTFS',
            volumeName: 'System',
          },
        ],
      },
    ],
    networkAdapters: [
      {
        name: 'Wi-Fi',
        description: 'Test Wireless Adapter',
        driverVersion: '2.0',
        mac: 'AA-BB-CC-DD-EE-01',
        status: 'Disconnected',
        state: 'down',
        carrier: 0,
        speedMbps: null,
        mtu: 1500,
        virtual: false,
        pnpDeviceId: 'PCI\\VEN_TEST&DEV_WIFI',
      },
      {
        name: 'Ethernet',
        description: 'Test Ethernet Controller',
        driverVersion: '3.0',
        mac: 'AA-BB-CC-DD-EE-02',
        status: 'Up',
        state: 'up',
        carrier: 1,
        speedMbps: 1000,
        mtu: 1500,
        virtual: false,
        pnpDeviceId: 'PCI\\VEN_TEST&DEV_ETH',
      },
      {
        name: 'vEthernet (Test)',
        description: 'Hyper-V Virtual Ethernet Adapter',
        mac: '00-15-5D-00-00-01',
        status: 'Up',
        state: 'up',
        carrier: 1,
        speedMbps: 10000,
        mtu: 1500,
        virtual: true,
      },
    ],
    errors: [],
  }
}

function cpuStatsFixture(idleBase, userBase = 100, sysBase = 50) {
  return {
    agg: {
      user: userBase * 2,
      nice: 0,
      system: sysBase * 2,
      idle: idleBase * 2,
      iowait: 0,
      irq: 0,
      softirq: 0,
      steal: 0,
      total: (userBase + sysBase + idleBase) * 2,
    },
    cores: [
      {
        id: 0,
        user: userBase,
        nice: 0,
        system: sysBase,
        idle: idleBase,
        iowait: 0,
        irq: 0,
        softirq: 0,
        steal: 0,
        total: userBase + sysBase + idleBase,
      },
      {
        id: 1,
        user: userBase,
        nice: 0,
        system: sysBase,
        idle: idleBase,
        iowait: 0,
        irq: 0,
        softirq: 0,
        steal: 0,
        total: userBase + sysBase + idleBase,
      },
    ],
  }
}

function nodeCpuTimesFixture(user, sys, idle) {
  return [
    { model: 'Test CPU', speed: 2500, times: { user, nice: 0, sys, idle, irq: 0 } },
    { model: 'Test CPU', speed: 2500, times: { user, nice: 0, sys, idle, irq: 0 } },
  ]
}

test('Windows identifiers and code label mappings', () => {
  assert.equal(normalizeLuid('luid_0x00000000_0x0000D410_phys_0'), LUID_INTEL)
  assert.equal(normalizeLuid('not-a-luid'), null)
  assert.equal(normalizeMac('AA-BB-CC-DD-EE-FF'), 'aa:bb:cc:dd:ee:ff')
  assert.equal(parseLinkSpeedMbps('1 Gbps'), 1000)
  assert.equal(parseLinkSpeedMbps('100 Mbps'), 100)
  assert.equal(parseLinkSpeedMbps('2.5 Gbps'), 2500)
  assert.equal(parseLinkSpeedMbps('0 bps'), null)
  assert.equal(parseLinkSpeedMbps('not a speed'), null)
  assert.equal(normalizeMountPoint('c:'), 'C:\\')
  assert.equal(normalizeMountPoint(' d:/data/ '), 'D:\\DATA')
  assert.equal(memoryTypeLabel(26), 'DDR4')
  assert.equal(memoryTypeLabel(34), 'DDR5')
  assert.equal(formFactorLabel(8), 'DIMM')
  assert.equal(cpuArchitectureLabel(9), 'x64')
  assert.equal(chassisTypeLabel(3), 'Desktop')
  assert.equal(gpuVendorInfo(0x10de).id, 'nvidia')
  assert.equal(gpuVendorInfo(0x1002).id, 'amd')
  assert.equal(gpuVendorInfo(0x8086).id, 'intel')
})

test('collector NDJSON parsing ignores noise and malformed lines', () => {
  assert.deepEqual(parseCollectorMessage('Warning: something noisy'), null)
  assert.deepEqual(parseCollectorMessage('{"type":"other","data":{}}'), null)
  assert.deepEqual(parseCollectorMessage('{broken'), null)
  const parsed = parseCollectorMessage(
    '{"type":"sample","ts":1700000000000,"data":{"diskPerf":[]}}',
  )
  assert.equal(parsed.type, 'sample')
  assert.deepEqual(parsed.data.diskPerf, [])
})

test('GPU performance counters select active DXGI adapters and exclude software renderers', () => {
  const memory = parseGpuAdapterMemory([
    { name: 'luid_0x00000000_0x0000D410_phys_0', dedicatedUsedBytes: 0, sharedUsedBytes: 500 * MIB },
    { name: 'luid_0x00000000_0x0000D853_phys_0', dedicatedUsedBytes: 0, sharedUsedBytes: 8192 },
  ])
  const adapters = rawInventoryFixture().dxgiAdapters
  assert.equal(memory.get(LUID_INTEL).sharedUsedBytes, 500 * MIB)
  assert.equal(memory.has(LUID_BASIC), true)
  const selected = selectDxgiAdapters(adapters, memory)
  assert.equal(selected.length, 1)
  assert.equal(selected[0].luid, LUID_INTEL)
  assert.equal(selected[0].name, 'Intel(R) UHD Graphics 730')

  // Before the first sample, duplicates must collapse to one hardware identity.
  const fallback = selectDxgiAdapters(adapters, new Map())
  assert.equal(fallback.length, 1)
  assert.equal(fallback[0].luid, LUID_INTEL)

  const engines = parseGpuEngineSummary([
    {
      luid: '0x00000000_0x0000D410',
      utilizationPct: 28.5,
      engines: { '3D': 28.5, VideoDecode: 4, VideoEncode: 2.5 },
    },
  ])
  const gpus = buildGenericGpus(adapters, {
    gpuAdapterMemory: [
      { name: 'luid_0x00000000_0x0000D410_phys_0', dedicatedUsedBytes: 16 * MIB, sharedUsedBytes: 500 * MIB },
    ],
    gpuEngines: [
      {
        luid: '0x00000000_0x0000D410',
        utilizationPct: 28.5,
        engines: { '3D': 28.5, VideoDecode: 4, VideoEncode: 2.5 },
      },
    ],
  }, rawInventoryFixture().videoControllers)
  assert.equal(engines.get(LUID_INTEL).engines.VideoDecode, 4)
  assert.equal(gpus.length, 1)
  assert.equal(gpus[0].vendor, 'intel')
  assert.equal(gpus[0].source, 'windows-perf')
  assert.equal(gpus[0].driverVersion, '32.0.101.7088')
  assert.equal(gpus[0].usage.gpuPct, 28.5)
  assert.equal(gpus[0].usage.decoderPct, 4)
  assert.equal(gpus[0].usage.encoderPct, 2.5)
  assert.equal(gpus[0].memory.integrated, true)
  assert.equal(gpus[0].memory.memoryPool, 'dedicated+shared')
  assert.equal(gpus[0].memory.totalBytes, 1152 * MIB)
  assert.equal(gpus[0].memory.usedBytes, 516 * MIB)
  assert.equal(gpus[0].memory.usagePct, 44.8)
  assert.equal(gpus[0].io.pcieRxBps, null)
})

test('generic GPU path falls back to physical video controllers without inventing telemetry', () => {
  const gpus = buildGenericGpus([], { gpuAdapterMemory: [], gpuEngines: [] }, rawInventoryFixture().videoControllers)
  assert.equal(gpus.length, 1)
  assert.equal(gpus[0].source, 'windows-video-controller')
  assert.equal(gpus[0].name, 'Intel(R) UHD Graphics 730')
  assert.equal(gpus[0].usage.gpuPct, null)
  assert.equal(gpus[0].memory.totalBytes, null)
  assert.equal(gpus[0].temperatureC, null)
})

test('normalizeWindowsInventory maps modules, controllers, disks and adapters', () => {
  const hardware = normalizeWindowsInventory(rawInventoryFixture())
  assert.equal(hardware.platform, 'win32')
  assert.equal(hardware.os.caption, 'Microsoft Windows 11 Pro')
  assert.equal(hardware.system.manufacturer, 'Test OEM')
  assert.equal(hardware.system.chassis, 'Desktop')
  assert.equal(hardware.cpu.architecture, 'x64')
  assert.equal(hardware.cpu.physicalCores, 6)
  assert.equal(hardware.memory.totalBytes, 16 * GIB)
  assert.equal(hardware.memory.moduleCount, 1)
  assert.equal(hardware.memory.modules[0].type, 'DDR4')
  assert.equal(hardware.memory.modules[0].formFactor, 'DIMM')
  assert.equal(hardware.memoryModules[0].configuredClockSpeedMHz, 2400)
  assert.equal(hardware.memoryModules[0].speedMHz, 3200)
  assert.equal(hardware.gpus.length, 1)
  assert.equal(hardware.gpus[0].driverVersion, '32.0.101.7088')
  assert.equal(hardware.gpus[0].memory.integrated, true)
  assert.equal(hardware.gpus[0].memory.memoryPool, 'dedicated+shared')
  assert.equal(hardware.videoControllers.length, 2)
  assert.equal(hardware.videoControllers.filter((v) => v.virtual).length, 1)
  assert.equal(hardware.disks[0].name, 'disk0')
  assert.equal(hardware.disks[0].health, 'passed')
  assert.equal(hardware.disks[0].temperatureC, 41)
  assert.equal(hardware.networkAdapters.length, 3)
  assert.equal(hardware.networkAdapters[0].mac, 'aa:bb:cc:dd:ee:01')
  assert.equal(hardware.networkAdapters[0].virtual, false)
  assert.equal(hardware.networkAdapters[2].virtual, true)
})

test('normalizeWindowsInventory merges WMI-free SMBIOS inventory and sorts disks by index', () => {
  const raw = {
    collectedAt: 1700000000000,
    os: { caption: 'Windows 10 Test', version: '10.0.19044', build: '19044', architecture: '64-bit' },
    computer: { manufacturer: 'Registry OEM', model: null, totalPhysicalMemoryBytes: null },
    enclosure: { serialNumber: null, chassisTypes: [] },
    cpu: {
      name: 'Fixture CPU @ 2.50GHz',
      manufacturer: 'Intel',
      sockets: null,
      physicalCores: null,
      logicalProcessors: 16,
      maxClockMHz: null,
      l2CacheKB: null,
      l3CacheKB: null,
      architectureCode: 9,
      processors: [
        {
          name: 'Fixture CPU @ 2.50GHz',
          manufacturer: 'Intel',
          currentClockMHz: 2499,
          logicalProcessors: 16,
        },
      ],
    },
    baseBoard: { manufacturer: 'PANSHI', product: 'X99', version: 'V9.0', serialNumber: null },
    bios: {
      manufacturer: 'American Megatrends Inc.',
      smbiosVersion: '2.7.1',
      version: '2.7.1',
      releaseDate: '01/02/2025',
    },
    memoryModules: [],
    videoControllers: [
      {
        name: 'Fixture GPU',
        vendor: 'Fixture',
        pnpDeviceId: 'PCI\\VEN_TEST&DEV_GPU',
        physical: true,
        virtual: false,
      },
    ],
    dxgiAdapters: [],
    smbiosBase64: buildSmbiosFixture().toString('base64'),
    disks: [
      {
        index: 2,
        name: 'disk2',
        model: 'Third Disk',
        busType: 'NVMe',
        type: 'nvme',
        sizeBytes: 256 * GIB,
        mounts: [{ device: 'C:', mountPoint: 'C:\\', fsType: 'NTFS', volumeName: 'System' }],
      },
      {
        index: 0,
        name: 'disk0',
        model: 'First Disk',
        busType: 'SATA',
        type: 'disk',
        sizeBytes: 512 * GIB,
        mounts: [{ device: 'D:', mountPoint: 'D:\\', fsType: 'NTFS', volumeName: 'Data' }],
      },
    ],
    networkAdapters: [
      {
        name: 'Ethernet',
        description: 'Fixture NIC',
        mac: 'AA-BB-CC-DD-EE-FF',
        state: 'up',
        carrier: 1,
        speedMbps: 1000,
        virtual: false,
      },
    ],
    errors: [],
  }
  const hardware = normalizeWindowsInventory(raw)
  assert.deepEqual(hardware.errors, [])
  assert.equal(hardware.os.caption, 'Windows 10 Test')
  assert.equal(hardware.cpu.sockets, 1)
  assert.equal(hardware.cpu.physicalCores, 8)
  assert.equal(hardware.cpu.logicalProcessors, 16)
  assert.equal(hardware.cpu.maxClockMHz, 4000)
  assert.equal(hardware.cpu.l2CacheKB, 2048)
  assert.equal(hardware.cpu.l3CacheKB, 9216)
  assert.equal(hardware.cpu.processors[0].socket, 'SOCKET 0')
  assert.equal(hardware.cpu.architecture, 'x64')
  assert.equal(hardware.bios.version, '2.7.1')
  assert.equal(hardware.motherboard.manufacturer, 'PANSHI')
  assert.equal(hardware.memory.moduleCount, 2)
  assert.equal(hardware.memory.totalBytes, 32 * GIB)
  assert.equal(hardware.memory.modules[0].type, 'DDR4')
  assert.equal(hardware.memory.modules[0].formFactor, 'DIMM')
  assert.equal(hardware.memory.modules[0].configuredClockSpeedMHz, 2933)
  assert.equal(hardware.system.chassis, 'Desktop')
  assert.deepEqual(hardware.disks.map((disk) => disk.index), [0, 2])
  assert.equal(hardware.disks[0].model, 'First Disk')
  assert.equal(hardware.videoControllers.length, 1)
  assert.equal(hardware.networkAdapters[0].mac, 'aa:bb:cc:dd:ee:ff')
})

test('Node CPU and frequency fixtures become aggregate and per-core counters', () => {
  const stats = readWindowsCpuStats(nodeCpuTimesFixture(100, 50, 850))
  assert.equal(stats.cores.length, 2)
  assert.equal(stats.agg.total, 2000)
  assert.equal(stats.cores[1].system, 50)
  assert.equal(readWindowsCpuFreqMHz(nodeCpuTimesFixture(1, 1, 1)), 2500)
  assert.equal(readWindowsCpuStats([]), null)
})

test('Windows mount and interface selectors honor configuration and connectivity', () => {
  const hardware = normalizeWindowsInventory(rawInventoryFixture())
  assert.equal(selectWindowsMounts(hardware, { mounts: 'auto' }).length, 1)
  assert.equal(selectWindowsMounts(hardware, { mounts: [os.tmpdir()] }).length, 1)
  assert.equal(selectWindowsMounts(hardware, { mounts: ['Z:\\'] }).length, 0)

  const details = new Map([
    ['Wi-Fi', { virtual: false, state: 'down', carrier: 0 }],
    ['Ethernet', { virtual: false, state: 'up', carrier: 1 }],
    ['vEthernet (Test)', { virtual: true, state: 'up', carrier: 1 }],
    ['Loopback Pseudo-Interface 1', { virtual: false, state: 'up', carrier: 1 }],
  ])
  assert.deepEqual(selectWindowsNetNames(details, {}), ['Ethernet'])
  assert.deepEqual(selectWindowsNetNames(details, { includeVirtualInterfaces: true }), [
    'Wi-Fi',
    'Ethernet',
    'vEthernet (Test)',
  ])
  assert.deepEqual(selectWindowsNetNames(details, { interfaces: ['Wi-Fi'] }), ['Wi-Fi'])
  const disconnectedOnly = new Map([['Wi-Fi', { virtual: false, state: 'down', carrier: 0 }]])
  assert.deepEqual(selectWindowsNetNames(disconnectedOnly, {}), ['Wi-Fi'])
})

test('Windows disk I/O combines read and write latency weighted by IOPS', () => {
  const io = computeWindowsDiskIo({
    diskPerf: [
      {
        index: 0,
        readBps: 1024,
        writeBps: 2048,
        readIops: 10,
        writeIops: 5,
        readAwaitMs: 1,
        writeAwaitMs: 3,
        utilPct: 12.5,
        queueLength: 2,
      },
      {
        index: 1,
        readBps: 0,
        writeBps: 0,
        readIops: 0,
        writeIops: 0,
        readAwaitMs: 0,
        writeAwaitMs: 0,
        utilPct: 0,
        queueLength: 0,
      },
    ],
  })
  assert.equal(io.get('disk0').awaitMs, 1.67)
  assert.equal(io.get('disk0').utilPct, 12.5)
  assert.equal(io.get('disk0').inflight, 2)
  assert.equal(io.get('disk1').awaitMs, 0)
})

test('Windows snapshot combines CPU, memory commit, disks, network, GPU and hardware inventory', () => {
  const rawInventory = rawInventoryFixture()
  const hardware = normalizeWindowsInventory(rawInventory)
  const cfg = normalizeConfig({ intervalMs: 2000, historyPoints: 30, gpuEnabled: false })
  const t1 = Date.now() - 5000
  const t2 = t1 + 2000
  const sample1 = {
    diskPerf: [
      {
        index: 0,
        readBps: 0,
        writeBps: 0,
        readIops: 0,
        writeIops: 0,
        readAwaitMs: 0,
        writeAwaitMs: 0,
        utilPct: 0,
        queueLength: 0,
      },
    ],
    netStats: [
      {
        name: 'Ethernet',
        rxBytes: 1000,
        txBytes: 2000,
        rxPackets: 10,
        txPackets: 20,
        rxErrors: 0,
        txErrors: 0,
        rxDrops: 0,
        txDrops: 0,
      },
    ],
    gpuAdapterMemory: [],
    gpuEngines: [],
    memoryPerf: {
      availableBytes: 8 * GIB,
      freeAndZeroPageListBytes: 2 * GIB,
      cacheBytes: 1 * GIB,
      committedBytes: 14 * GIB,
      commitLimitBytes: 16 * GIB,
    },
    thermal: [],
    errors: [],
  }
  const sample2 = {
    ...sample1,
    diskPerf: [
      {
        index: 0,
        readBps: 1024,
        writeBps: 2048,
        readIops: 10,
        writeIops: 5,
        readAwaitMs: 1,
        writeAwaitMs: 3,
        utilPct: 12.5,
        queueLength: 1,
      },
    ],
    netStats: [
      {
        name: 'Ethernet',
        rxBytes: 3000,
        txBytes: 3000,
        rxPackets: 30,
        txPackets: 40,
        rxErrors: 0,
        txErrors: 0,
        rxDrops: 0,
        txDrops: 0,
      },
    ],
    gpuAdapterMemory: [
      { name: 'luid_0x00000000_0x0000D410_phys_0', dedicatedUsedBytes: 0, sharedUsedBytes: 0 },
    ],
    gpuEngines: [],
  }
  const interfaces = { Ethernet: [{ address: '192.0.2.10', family: 'IPv4', internal: false }] }
  const raw1 = buildWindowsRaw({
    now: t1,
    sample: sample1,
    hardware,
    rawInventory,
    dxgiAdapters: rawInventory.dxgiAdapters,
    config: cfg,
    cpus: nodeCpuTimesFixture(100, 50, 850),
    interfaces,
    memory: { total: 16 * GIB, free: 4 * GIB },
    uptimeSec: 3600,
  })
  const raw2 = buildWindowsRaw({
    now: t2,
    sample: sample2,
    hardware,
    rawInventory,
    dxgiAdapters: rawInventory.dxgiAdapters,
    config: cfg,
    cpus: nodeCpuTimesFixture(125, 55, 920),
    interfaces,
    memory: { total: 16 * GIB, free: 4 * GIB },
    uptimeSec: 3602,
  })
  // Non-zero GPU fixture is needed only for the GPU assertions below.
  raw2.gpus = buildGenericGpus(rawInventory.dxgiAdapters, {
    gpuAdapterMemory: [
      {
        name: 'luid_0x00000000_0x0000D410_phys_0',
        dedicatedUsedBytes: 50 * MIB,
        sharedUsedBytes: 500 * MIB,
      },
    ],
    gpuEngines: [
      {
        luid: '0x00000000_0x0000D410',
        utilizationPct: 25,
        engines: { '3D': 25, VideoDecode: 3 },
      },
    ],
  }, rawInventory.videoControllers)

  const host = new HostMonitor(
    { intervalMs: 2000, historyPoints: 30, gpuEnabled: true },
    { platform: 'win32', windowsCollector: { stop() {}, nextRaw() {} } },
  )
  host.hostInfo = {
    hostname: 'test-host',
    osName: 'Windows_NT 10.0.26300',
    kernel: '10.0.26300',
    platform: 'win32',
    arch: 'x64',
    cpuModel: 'Test Core i5',
    cores: 2,
  }
  const snap = host.buildSnapshot(raw2, raw1, 2000, t2)
  assert.equal(snap.ready, true)
  assert.equal(snap.platform, 'win32')
  assert.equal(snap.host.osName, 'Microsoft Windows 11 Pro')
  assert.equal(snap.cpu.usagePct, 30)
  assert.equal(snap.cpu.physicalCores, 6)
  assert.equal(snap.cpu.userPct, 25)
  assert.equal(snap.cpu.systemPct, 5)
  assert.deepEqual(snap.cpu.cores.map((c) => c.usagePct), [30, 30])
  assert.equal(snap.cpu.load.load1, null)
  assert.equal(snap.cpu.temperatureC, null)
  assert.equal(snap.cpu.reasons.some((r) => r.code === 'cpu.temp' && r.severity === 'unknown'), true)
  assert.equal(snap.memory.totalBytes, 16 * GIB)
  assert.equal(snap.memory.usagePct, 50)
  assert.equal(snap.memory.cachedBytes, 1 * GIB)
  assert.equal(snap.memory.freeBytes, 2 * GIB)
  assert.equal(snap.memory.swapSupported, false)
  assert.equal(snap.memory.swapTotalBytes, null)
  assert.equal(snap.memory.commit.usedBytes, 14 * GIB)
  assert.equal(snap.memory.commit.usagePct, 87.5)
  assert.equal(snap.memory.status, 'warn')
  assert.equal(snap.memory.reasons.some((r) => r.code === 'mem.commit' && r.severity === 'warn'), true)

  assert.equal(snap.disks.length, 1)
  const disk = snap.disks[0]
  assert.equal(disk.name, 'disk0')
  assert.equal(disk.type, 'nvme')
  assert.equal(disk.health, 'passed')
  assert.equal(disk.io.readBps, 1024)
  assert.equal(disk.io.writeBps, 2048)
  assert.equal(disk.io.readIops, 10)
  assert.equal(disk.io.writeIops, 5)
  assert.equal(disk.io.awaitMs, 1.67)
  assert.equal(disk.io.utilPct, 12.5)
  assert.equal(disk.temperature.source, 'windows-storage')
  assert.equal(disk.temperature.valueC, 41)
  assert.equal(disk.mounts.length, 1)
  assert.equal(disk.mounts[0].mountPoint, os.tmpdir().replace(/[\\/]+$/, ''))
  assert.equal(Number.isFinite(disk.mounts[0].usagePct), true)

  assert.equal(snap.network.interfaces.length, 1)
  const iface = snap.network.interfaces[0]
  assert.equal(iface.name, 'Ethernet')
  assert.equal(iface.state, 'up')
  assert.equal(iface.speedMbps, 1000)
  assert.equal(iface.rxBps, 1000)
  assert.equal(iface.txBps, 500)
  assert.equal(iface.addresses[0].address, '192.0.2.10')
  assert.equal(iface.status, 'ok')

  assert.equal(snap.gpu.available, true)
  assert.equal(snap.gpu.vendor, 'intel')
  assert.equal(snap.gpu.count, 1)
  assert.equal(snap.gpu.usagePct, 25)
  assert.equal(snap.gpu.memory.usagePct, 47.7)
  assert.equal(snap.gpu.driverVersion, '32.0.101.7088')
  assert.equal(snap.gpus[0].source, 'windows-perf')
  assert.equal(snap.gpus[0].memory.integrated, true)
  assert.equal(snap.gpus[0].usage.decoderPct, 3)
  assert.equal(snap.gpus[0].reasons.some((r) => r.code === 'gpu.temp'), true)
  assert.equal(snap.hardware.available, true)
  assert.equal(snap.hardware.disks[0].name, 'disk0')
  assert.equal(snap.hardware.gpus.length, 1)
  assert.equal(snap.historyWindowSec, 58)
  assert.equal(host.getHistory(60).data.points.length, 1)
  assert.equal(host.getHistory(60).data.points[0].gpu, 25)
  assert.equal(snap.overallReasons.some((r) => r.code === 'mem.commit'), true)
  assert.equal(snap.incomplete, true)

  const highPoolRaw = {
    ...raw2,
    gpus: raw2.gpus.map((gpuInfo) => ({
      ...gpuInfo,
      memory: { ...gpuInfo.memory, usagePct: 96, usedBytes: 1100 * MIB },
    })),
  }
  const highPoolSnap = host.buildSnapshot(highPoolRaw, raw2, 2000, t2 + 2000)
  const poolReason = highPoolSnap.gpus[0].reasons.find((reason) => reason.code === 'gpu.memoryPool')
  assert.equal(poolReason.severity, 'crit')
  assert.equal(poolReason.limit, 95)
})

test('nvidia-smi GPUs take precedence over generic Windows NVIDIA entries and Intel is appended', () => {
  const rawInventory = rawInventoryFixture()
  const hardware = normalizeWindowsInventory(rawInventory)
  const t = 1700000000000
  const cfg = normalizeConfig({ intervalMs: 2000, gpuEnabled: true })
  const baseSample = {
    diskPerf: [],
    netStats: [],
    gpuAdapterMemory: [],
    gpuEngines: [],
    memoryPerf: {},
    thermal: [],
    errors: [],
  }
  const cpus = nodeCpuTimesFixture(100, 50, 850)
  const rawPrev = buildWindowsRaw({
    now: t,
    sample: baseSample,
    hardware,
    rawInventory,
    config: cfg,
    cpus,
    interfaces: {},
    memory: { total: 16 * GIB, free: 8 * GIB },
  })
  const rawCur = buildWindowsRaw({
    now: t + 2000,
    sample: baseSample,
    hardware,
    rawInventory,
    config: cfg,
    cpus: nodeCpuTimesFixture(125, 55, 920),
    interfaces: {},
    memory: { total: 16 * GIB, free: 8 * GIB },
  })
  const genericNvidia = {
    index: 9,
    name: 'NVIDIA Test GPU',
    vendor: 'nvidia',
    vendorName: 'NVIDIA',
    source: 'windows-perf',
    usage: { gpuPct: 5 },
    memory: { totalBytes: 8 * GIB, usedBytes: 1 * GIB, freeBytes: 7 * GIB, usagePct: 12.5 },
    io: {},
    load: { processCount: null, processes: [] },
  }
  rawCur.gpus = [...rawCur.gpus, genericNvidia]
  const host = new HostMonitor(cfg, {
    platform: 'win32',
    windowsCollector: { stop() {}, nextRaw() {} },
  })
  host.hostInfo = { hostname: 'test-host', cores: 2 }
  host.gpuData = {
    at: t + 2000,
    driverVersion: '555.00',
    gpus: [
      {
        index: 0,
        name: 'NVIDIA Test GPU',
        vendor: 'nvidia',
        source: 'nvidia-smi',
        usage: { gpuPct: 40, memoryPct: 20, encoderPct: 5, decoderPct: 3 },
        memory: { totalBytes: 8 * GIB, usedBytes: 2 * GIB, freeBytes: 6 * GIB, usagePct: 25 },
        io: { memoryUtilPct: 20, pcieRxBps: 1024, pcieTxBps: 2048 },
        load: { processCount: 0, processMemoryBytes: 0, processes: [] },
        temperatureC: 55,
      },
    ],
  }
  const snap = host.buildSnapshot(rawCur, rawPrev, 2000, t + 2000)
  assert.equal(snap.gpus.length, 2)
  assert.equal(snap.gpus[0].source, 'nvidia-smi')
  assert.equal(snap.gpus[0].vendor, 'nvidia')
  assert.equal(snap.gpus[0].temperatureC, 55)
  assert.equal(snap.gpus[1].source, 'windows-perf')
  assert.equal(snap.gpus[1].vendor, 'intel')
  assert.equal(snap.gpus[1].index, 1)
  assert.equal(snap.gpu.vendor, 'mixed')
  assert.equal(snap.gpu.count, 2)
  assert.equal(snap.gpu.driverVersion, '555.00')
  assert.equal(snap.gpu.usagePct, 40)
  assert.equal(snap.gpu.temperatureC, 55)
  assert.equal(snap.gpu.io.pcieRxBps, 1024)
})

test('existing NVIDIA parser stays compatible with Linux-style -q output', () => {
  const parsed = parseNvidiaSmi(`
Driver Version                          : 550.54

GPU 00000000:01:00.0
    Product Name                        : NVIDIA Test GPU
    GPU UUID                            : GPU-1234
    Fan Speed                           : 30 %
    Performance State                   : P0
    Temperature
        GPU Current Temp                : 45 C
    FB Memory Usage
        Total                           : 8192 MiB
        Used                            : 1024 MiB
        Free                            : 7168 MiB
    Utilization
        GPU                             : 12 %
        Memory                          : 4 %
    Processes                             : 4242
        Type                              : C
        Process Name                      : test.exe
        GPU Memory Usage                  : 512 MiB
`)
  assert.equal(parsed.driverVersion, '550.54')
  assert.equal(parsed.gpus.length, 1)
  assert.equal(parsed.gpus[0].name, 'NVIDIA Test GPU')
  assert.equal(parsed.gpus[0].temperatureC, 45)
  assert.equal(parsed.gpus[0].memory.totalBytes, 8192 * MIB)
  assert.equal(parsed.gpus[0].usage.gpuPct, 12)
  assert.equal(parsed.gpus[0].load.processCount, 1)
  assert.equal(parsed.gpus[0].load.processes[0].name, 'test.exe')
})
